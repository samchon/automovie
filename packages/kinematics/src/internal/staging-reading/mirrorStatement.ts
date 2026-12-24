import type {
  AutoMovieResolvedNumbers,
  IAutoMovieBodySet,
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameBody,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieStagingMeasure,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMirror } from "./IMirror";
import type { IMirroredCoordinate } from "./IMirroredCoordinate";
import type { IReading } from "./IReading";
import type { IStatementAtom } from "./IStatementAtom";
import type { PlainFrame } from "./PlainFrame";
import type { PlainStatement } from "./PlainStatement";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { mapStatement } from "./mapStatement";
import { mirrorBodyFrame } from "./mirrorBodyFrame";
import { mirrorCoordinate } from "./mirrorCoordinate";
import { mirrorDirections } from "./mirrorDirections";
import { mirrorFrame } from "./mirrorFrame";
import { mirrorTransform } from "./mirrorTransform";
import { mirrorVector } from "./mirrorVector";
import { openReport } from "./openReport";
import { scaleScalar } from "./scaleScalar";

/**
 * Read a statement through a symmetry of one body: names of its parts become those of their
 * images, and numbers in mirrored axes change with them.
 */
export function mirrorStatement(
  reading: IReading,
  mirror: IMirror,
  segments: ReadingPath,
  statement: PlainStatement,
): PlainStatement {
  if (statement.type === "coupling")
    refuse([...segments, "tie"], "The numbers of a tie change their sides in the image, and that is not written yet.", "State the tie of each side.");
  return mapStatement(statement, segments, (atom: IStatementAtom): unknown => {
    const { field, value, owners } = atom;
    const holder: Owner = owners[owners.length - 1]!;
    switch (field.type) {
      case "frame": {
        const frame = value as PlainFrame;
        const bare: boolean = holder["type"] === "cover" || holder["type"] === "taken" || holder["type"] === "surface";
        return bare && frame.type === "body" && frame.body === mirror.id
          ? mirrorBodyFrame(reading, mirror, atom.segments, frame).image
          : mirrorFrame(reading, mirror, atom.segments, frame).frame;
      }
      case "vector":
        return turns(field.axes, owners) ? mirrorVector(mirror, value as IAutoMovieVector3, field.holds === "spin") : value;
      case "rotation":
        return turns(field.axes, owners) ? mirrorTransform(mirror, { position: { x: 0, y: 0, z: 0 }, rotation: value as IAutoMovieQuaternion }).rotation : value;
      case "transform":
        return turns(field.axes, owners) ? mirrorTransform(mirror, value as IAutoMovieRigidTransform) : value;
      case "directions":
        return turns(field.axes, owners) ? mirrorDirections(mirror, value as AutoMovieResolvedNumbers<IAutoMovieDirections>) : value;
      case "coordinate": {
        const { body, of, axis } = value as IAutoMovieCoordinateReference;
        if (body !== mirror.id) return value;
        const { factor, offset, ...image } = mirrorCoordinate(mirror, axis === undefined ? { of } : { of, axis });
        return { body, ...image };
      }
      case "values":
        return owners[0]!["body"] !== mirror.id ? value : (value as readonly AutoMovieResolvedNumbers<IAutoMovieStagingValue>[]).map((
          one,
          index: number,
        ) => {
          const { factor, offset, ...image } = mirrorCoordinate(mirror, one);
          const side: number = known(factor, [...atom.segments, index]);
          return { ...image, value: side * one.value + offset, ...(one.rate === undefined ? {} : { rate: side * one.rate }) };
        });
      case "number":
        return mirrorNumber(atom, value as number);
      case "bounds": {
        const { factor, offset } = measured(holder["measure"] as IAutoMovieStagingMeasure);
        const side: number = known(factor, atom.segments);
        const { least, most } = value as { readonly least?: number; readonly most?: number };
        if (side === 1 && offset === 0) return value;
        const [low, high] = side < 0 ? [most, least] : [least, most];
        return {
          ...(low === undefined ? {} : { least: scaleScalar(low, side, offset) }),
          ...(high === undefined ? {} : { most: scaleScalar(high, side, offset) }),
        };
      }
      case "set": {
        const { only, ...rest } = value as IAutoMovieBodySet;
        return only === undefined ? value : { ...rest, only: only.map((
          part,
          index: number,
        ) => mirrorPart(part, [...atom.segments, "only", index])) };
      }
      case "part":
        return mirrorPart(value as IAutoMovieBodySet.IPart, atom.segments);
      case "value":
        if (
          field.sided && mirror.hand < 0 && ("on" in owners[1]! ? (owners[1]!["on"] as IAutoMovieFrameBody).body === mirror.id : turns("in", owners))
        )
          refuse(atom.segments, "The way turns to one side, and its image is not written yet.", "State the way of each side.");
        return value;
      case "body":
      case "duration":
      case "interval":
      case "list":
      case "measure":
      case "moment":
      case "predicate":
      case "record":
      case "scalar":
      case "statement":
      case "union":
      case "until":
      case "window":
        return value;
    }
  });

  function mirrorNumber(
    { segments: place, owners }: IStatementAtom,
    value: number,
  ): number {
    const name: string | number = place[place.length - 1]!;
    const holder: Owner = owners[owners.length - 1]!;
    if (name === "change")
      return times(owners[owners.length - 2]!["coordinate"], value, place);
    if (name === "factor" && holder["type"] === "coordinate") {
      const { law } = owners[0]! as Extract<PlainStatement, { readonly type: "addition" }>;
      return times(
        holder["coordinate"],
        law.type === "lag" ? times(law.of, value, place) : value,
        place,
      );
    }
    const rate: Owner | undefined = owners.find(
      (one: Owner): boolean => one["type"] === "rate" && one["coordinate"] !== undefined,
    );
    if (rate !== undefined) return times(rate["coordinate"], value, place);
    if (name === "at" && owners[1]?.["factors"] !== undefined) {
      const { factor, offset } = measured(
        owners[1]!["measure"] as IAutoMovieStagingMeasure,
      );
      if (factor !== 1 || offset !== 0)
        refuse(place, "The measured value changes its sign in the image.", "State the addition for each side.");
    }
    if (
      value !== 0 &&
      mirror.hand < 0 &&
      owners.some((one: Owner): boolean => one["type"] === "along") &&
      turns("frame", owners)
    )
      refuse(place, "It is counted to one side of the way, and its image is not written yet.", "State the way of each side.");
    return value;
  }

  function turns(axes: string, owners: readonly Owner[]): boolean {
    const owner: Owner | undefined = [...owners].reverse().find(
      (one: Owner): boolean => one[axes] !== undefined,
    );
    // Without a frame of its own the root of a base is stated in that of its way.
    if (owner === undefined) return owners[0]!["body"] === mirror.id;
    return mirrorFrame(
      { ...reading, report: openReport() },
      mirror,
      [],
      owner[axes] as PlainFrame,
    ).turned;
  }

  function measured(measure: IAutoMovieStagingMeasure): Factors {
    if (measure.type === "rate")
      return { factor: measured(measure.of).factor, offset: 0 };
    return measure.type === "coordinate"
      ? factorsOf(measure.coordinate)
      : { factor: 1, offset: 0 };
  }

  function factorsOf(coordinate: unknown): Factors {
    const one = coordinate as IAutoMovieCoordinateReference;
    return one.body === mirror.id
      ? mirrorCoordinate(mirror, one)
      : { factor: 1, offset: 0 };
  }

  function times(
    coordinate: unknown,
    value: number,
    place: ReadingPath,
  ): number {
    return known(factorsOf(coordinate).factor, place) * value;
  }

  function known(factor: number | null, place: ReadingPath): number {
    if (factor === null)
      refuse(place, "The parts of this share change in unlike ways in the image.", "Name the joints one by one.");
    return factor ?? 1;
  }

  function mirrorPart(
    { body, part }: IAutoMovieBodySet.IPart,
    place: ReadingPath,
  ): IAutoMovieBodySet.IPart {
    if (body !== mirror.id) return { body, part };
    const { names, places, links } = mirror.layout;
    const found = names.frames.get(part);
    if (found?.kind === "link")
      return { body, part: links[mirror.images.links[places[found.index]!]!]!.id };
    if (names.solids.has(part))
      refuse(place, "A symmetry tells the image of a link and not of a single solid.", "Name the link.");
    return { body, part };
  }

  function refuse(place: ReadingPath, reason: string, fix: string): void {
    addFinding(reading.report, {
      kind: "unsupported",
      segments: place,
      value: mirror.declared.id,
      expected: "A statement with an image",
      reason,
      fix,
    });
  }
}

/** A record around a field, whose own fields are only known by name here. */
type Owner = IStatementAtom["owners"][number];

/** The value and the rate of a coordinate at its image. */
type Factors = Pick<IMirroredCoordinate, "factor" | "offset">;
