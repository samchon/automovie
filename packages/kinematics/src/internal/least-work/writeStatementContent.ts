import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStatementAtom } from "../staging-reading/IStatementAtom";
import type { PlainStatement } from "../staging-reading/PlainStatement";
import type { ResolvedAtom } from "../staging-reading/ResolvedAtom";
import { listAtoms } from "../staging-reading/listAtoms";
import { mapStatement } from "../staging-reading/mapStatement";
import type { IContent } from "./IContent";
import type { IProblemNames } from "./IProblemNames";
import type { IProblemView } from "./IProblemView";
import { frameUnknowns } from "./frameUnknowns";
import { imageStatement } from "./imageStatement";
import { imageValue } from "./imageValue";
import { poseBody } from "./poseBody";
import { problemValue } from "./problemValue";
import { statementInterval } from "./statementInterval";
import { writeFrameContent } from "./writeFrameContent";
import { writeRootContent } from "./writeRootContent";

/** Fields that no answer rests on. */
const SILENT: ReadonlySet<string> = new Set([
  "id",
  "location",
  "symmetry",
  "required",
  "rank",
]);

/** Fields whose numbers count in seconds. */
const TIMED: ReadonlySet<string> = new Set([
  "over",
  "speed",
  "speedTolerance",
  "turnTolerance",
  "velocity",
  "rate",
  "acceleration",
  "braking",
  "jerk",
  "frequency",
  "ramp",
  "later",
  "fade",
  "time",
]);

/**
 * Write what a statement asks in the time of the span. `false` when the problem does not hold
 * all that it reads.
 *
 * A statement that began before the span or ends after it counts from end to end, whenever
 * that was. A value that it kept from another moment is written as it was then.
 */
export function writeStatementContent(
  content: IContent,
  view: IProblemView,
  number: number,
  ranks: readonly number[],
): boolean {
  const { props: { staging, schedule, reads, pieces }, problem: { span: { interval } }, image, names } = view;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const statement: PlainStatement | null = imageStatement(one, image);
  if (statement === null) return false;
  const time: IAutoMovieMotionInterval = statementInterval(one, schedule)!;
  content.text(
    one.statement.type,
    one.rank === null ? -1 : ranks.indexOf(one.rank),
  );
  writeWithin(time.start);
  writeWithin(time.end);
  if (statement.type === "base") {
    writeCorrection(statement.correction!);
    return true;
  }

  mapStatement(statement, [], (
    { field, value, segments, owners }: IStatementAtom,
  ): unknown => {
    if (SILENT.has(String(segments[0]))) return value;
    // How fast something changes is asked by a measure or a course of this name.
    if (owners.some(({ type }): boolean => type === "rate")) content.lasts();
    if (field.type === "number") writeNumbers(segments, [value as number]);
    if (field.type === "vector")
      writeNumbers(segments, numbersOf(value as IAutoMovieVector3));
    if (field.type === "rotation")
      writeTurn(segments, value as IAutoMovieQuaternion);
    if (field.type === "transform") {
      const { position, rotation } = value as IAutoMovieRigidTransform;
      writeNumbers(segments, numbersOf(position));
      writeTurn(segments, rotation);
    }
    if (field.type === "values")
      for (
        const own of
        value as readonly (IAutoMovieStagingValue & { readonly value: number; readonly rate?: number })[]
      ) {
        writeNumbers(segments, [own.value]);
        if (own.rate !== undefined)
          writeNumbers([...segments, "rate"], [own.rate]);
      }
    if (field.type === "value")
      content.text(problemValue(segments), problemValue(value));
    if (field.type === "directions")
      content.text(...Object.entries(value as Readonly<Record<string, { readonly type: string } | undefined>>).flatMap((
      [name, own],
    ) => (own === undefined ? [] : [`${name}:${own.type}`])));
    return value;
  });
  return listAtoms(one).every(writeAtom) &&
    reads.statements[number]!.values.every(writeKept);

  /** A second outside the span counts as its end, since only what happens inside is asked. */
  function writeWithin(second: number): void {
    content.second(Math.min(Math.max(second, interval.start), interval.end));
  }

  function writeNumbers(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    values: readonly number[],
  ): void {
    content.text(problemValue(segments));
    content.ratios(...values);
    if (segments.some((segment): boolean => TIMED.has(String(segment))))
      content.lasts();
  }

  function writeTurn(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    rotation: IAutoMovieQuaternion,
  ): void {
    content.text(problemValue(segments));
    content.attitude(rotation);
  }

  function writeAtom(atom: ResolvedAtom): boolean {
    const [field] = atom.path;
    if (field === "during" || field === "when") return true;
    content.text(problemValue(atom.path));
    switch (atom.type) {
      case "frame":
        return writeFrameContent(content, view, atom.frame);
      case "coordinate":
        writeUse(atom.use);
        return true;
      case "body":
        content.text(names.get(atom.body)?.place ?? -1);
        return true;
      case "set":
        // The solids of an image are not stated, so a set is only compared as it is.
        if (
          [...image.bodies.values()].some(({ symmetry }): boolean => symmetry >= 0) ||
          image.hand < 0 ||
          atom.set.carried
        )
          return false;
        for (const { body, links, solids } of atom.set.parts) {
          const named: IProblemNames | undefined = names.get(body);
          if (named === undefined) return false;
          content.text(
            named.place,
            view.rigNumber(staging.bodies[body]!.rig),
            ...links,
            "solids",
            ...solids,
          );
        }
        return true;
      case "moment": {
        const second: number = schedule.seconds[atom.moment]!;
        // A direction that is kept counts from end to end. Keys outside the span still shape a way.
        if (field === "hold" || atom.path[1] === "hold") writeWithin(second);
        else content.second(second);
        return true;
      }
      case "statement":
        return false;
    }
  }

  function writeUse(
    { body, coordinates, shares }: IAutoMovieResolvedCoordinateUse,
  ): void {
    const named: IProblemNames | undefined = names.get(body);
    content.text(named?.place ?? -1);
    content.sorted(
      Array.from(
        coordinates,
        (coordinate: number, slot: number) => (part: IContent): void => {
          part.text(named?.coordinates.get(coordinate) ?? -1);
          if (shares !== null) part.ratios(shares[slot]!);
        },
      ),
    );
  }

  function writeKept({ moment, of }: IAutoMovieResolvedReads.IValue): boolean {
    const frames = of.type === "frame" ? [one.frames[of.frame]!] : one.frames;
    const bodies: readonly number[] = [
      ...new Set(frames.flatMap((frame) => frameUnknowns(staging, frame)).map((
        { body },
      ): number => body)),
    ];
    const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
    for (const body of bodies) {
      const named: IProblemNames | undefined = names.get(body);
      const pose: IAutoMovieResolvedPose.IBody | string = poseBody(
        staging,
        pieces,
        body,
        schedule.seconds[moment]!,
        moment === one.to ? "left" : "right",
        seen,
      );
      if (named === undefined || typeof pose === "string") return false;
      content.text("kept", named.place);
      writeRootContent(content, view, body, pose.root);
      const { factors } = image.bodies.get(body)!;
      for (
        const [coordinate, place] of
        [...named.coordinates].sort((a, b): number => a[1] - b[1])
      ) {
        content.text(place);
        content.values(
          staging.bodies[body]!.rig.coordinates[coordinate]!.unit,
          imageValue(factors[coordinate]!, pose.values[coordinate]!),
        );
      }
    }
    return true;
  }

  /** What a base lets a correction move, how dearly and how long. A joint that is not read is left out. */
  function writeCorrection(
    { root, costs, fade }: NonNullable<Extract<PlainStatement, { readonly type: "base" }>["correction"]>,
  ): void {
    const own: IProblemNames | undefined = names.get(one.bodies[0]!);
    const atoms = listAtoms(one).flatMap(
      (atom) => (atom.type === "coordinate" && atom.path[0] === "correction"
        ? [{ field: atom.path[1], index: Number(atom.path[2]), use: atom.use }]
        : []),
    );
    const read = ({ use }: (typeof atoms)[number]): boolean => Array.from(use.coordinates).some(
      (coordinate: number): boolean => own?.coordinates.has(coordinate) === true,
    );
    const parts = (field: string) => atoms.filter((atom): boolean => atom.field === field && read(atom)).map(
      ({ use, index }) => (part: IContent): void => {
        part.text(
          ...Array.from(use.coordinates, (coordinate: number): number => own?.coordinates.get(coordinate) ?? -1).sort((
            a: number,
            b: number,
          ): number => a - b),
        );
        if (field === "costs") part.ratios(costs![index]!.cost);
      },
    );
    content.text(
      own?.place ?? -1,
      root ?? true,
      atoms.some(({ field }): boolean => field === "by"),
    );
    content.sorted(parts("by"));
    content.sorted(parts("costs"));
    if (fade === undefined) return;
    content.ratios(fade.before, fade.after);
    content.lasts();
  }
}

function numbersOf({ x, y, z }: IAutoMovieVector3): readonly number[] {
  return [x, y, z];
}
