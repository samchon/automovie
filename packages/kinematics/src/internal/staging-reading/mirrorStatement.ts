import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieBodySet,
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameBody,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieStagingCouplingMember,
  IAutoMovieStagingCycle,
  IAutoMovieStagingMeasure,
  IAutoMovieStagingValue,
  IAutoMovieSurfacePlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMirror } from "./IMirror";
import type { IMirroredCoordinate } from "./IMirroredCoordinate";
import type { IMirroredMember } from "./IMirroredMember";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IStatementAtom } from "./IStatementAtom";
import type { PlainFrame } from "./PlainFrame";
import type { PlainStatement } from "./PlainStatement";
import { directionSigns } from "./directionSigns";
import { findStatements } from "./findStatements";
import { mapStatement } from "./mapStatement";
import { mirrorBodyFrame } from "./mirrorBodyFrame";
import { mirrorCoordinate } from "./mirrorCoordinate";
import { mirrorDirections } from "./mirrorDirections";
import { mirrorFrame } from "./mirrorFrame";
import { mirrorLean } from "./mirrorLean";
import { mirrorLegs } from "./mirrorLegs";
import { mirrorTie } from "./mirrorTie";
import { mirrorTransform } from "./mirrorTransform";
import { mirrorVector } from "./mirrorVector";
import { scaleScalar } from "./scaleScalar";

/**
 * Read a statement through a symmetry of one body: names of its parts become those of their
 * images, and numbers in mirrored axes change with them.
 *
 * @param symmetry The one of `entry` that is read. A relation that a tie names is mirrored too
 * where it is read through the same one.
 */
export function mirrorStatement(
  reading: IReading,
  mirror: IMirror,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  statement: PlainStatement,
  { entry, symmetry }: {
    readonly entry: IReadingEntry;
    readonly symmetry: IAutoMovieStagingCycle.ISymmetry;
  },
): PlainStatement {
  let quiet: IReading | undefined;
  const turnedByFrame: Map<PlainFrame, boolean> = new Map();
  const mirroredByRelation: Map<string, boolean> = new Map();
  const quietReading = (): IReading => {
    quiet ??= { ...reading, report: AutoMovieGeometryRigReadingOperations.openReport() };
    return quiet;
  };
  const isFrameTurned = (frame: PlainFrame): boolean => {
    let known: boolean | undefined = turnedByFrame.get(frame);
    if (known === undefined) {
      known = mirrorFrame(quietReading(), mirror, [], frame).turned;
      turnedByFrame.set(frame, known);
    }
    return known;
  };
  if (statement.type === "coupling")
    return { ...statement, tie: mirrorTie(statement.tie, imageOfMember) };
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
          return {
            ...image,
            value: side * one.value + offset,
            ...(one.rate === undefined ? {} : { rate: side * one.rate }),
            ...(one.incoming && { incoming: {
              value: side * one.incoming.value + offset,
              rate: side * one.incoming.rate,
            } }),
          };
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
      case "value": {
        if (field.sided !== true) return value;
        const on = owners[1]!["on"] as IAutoMovieFrameBody | undefined;
        if (on === undefined)
          return turns("in", owners) ? mirrorLegs(mirror.signs, value as readonly IAutoMovieMotionTrajectory.ILeg[]) : value;
        const place = value as IAutoMovieSurfacePlace;
        return on.body === mirror.id
          ? (mirrorBodyFrame(reading, mirror, atom.segments, { ...on, at: place }).image.at ?? place)
          : place;
      }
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

  function imageOfMember(
    member: IAutoMovieStagingCouplingMember,
    path: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): IMirroredMember<IAutoMovieStagingCouplingMember> {
    if (member.type === "direction")
      return {
        member,
        factor: isMirrored(member.relation) ? directionSigns(mirror)[member.direction] : 1,
        offset: 0,
      };
    const { body, of, axis } = member.coordinate;
    if (body !== mirror.id) return { member, factor: 1, offset: 0 };
    const { factor, offset, ...image } = mirrorCoordinate(
      mirror,
      axis === undefined ? { of } : { of, axis },
    );
    return {
      member: { ...member, coordinate: { body, ...image } },
      factor: known(factor, [...segments, "tie", ...path]),
      offset,
    };
  }

  /** Whether the directions of a relation are read in axes that this symmetry turns over. */
  function isMirrored(id: string): boolean {
    let known: boolean | undefined = mirroredByRelation.get(id);
    if (known !== undefined) return known;
    // An unknown name is reported where the names are resolved.
    const silent: IReading = quietReading();
    const [number] = findStatements(silent, entry, segments, id);
    const relation: IReadingEntry | undefined = reading.numbered[number ?? -1];
    known = relation?.node.type === "relation" &&
      relation.symmetries.includes(symmetry) &&
      isFrameTurned(relation.node.a as PlainFrame);
    mirroredByRelation.set(id, known);
    return known;
  }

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
      owners.some((one: Owner): boolean => one["type"] === "along") &&
      turns("frame", owners)
    )
      return mirrorLean(mirror, place) * value;
    return value;
  }

  function turns(axes: string, owners: readonly Owner[]): boolean {
    let owner: Owner | undefined;
    for (let i: number = owners.length - 1; i >= 0; --i) {
      const one: Owner = owners[i]!;
      if (one[axes] !== undefined) {
        owner = one;
        break;
      }
    }
    // Without a frame of its own the root of a base is stated in that of its way.
    if (owner === undefined) return owners[0]!["body"] === mirror.id;
    return isFrameTurned(owner[axes] as PlainFrame);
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
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): number {
    return known(factorsOf(coordinate).factor, place) * value;
  }

  function known(factor: number | null, place: AutoMovieGeometryRigReadingOperations.ReadingPath): number {
    if (factor === null)
      refuse(place, "The parts of this share change in unlike ways in the image.", "Name the joints one by one.");
    return factor ?? 1;
  }

  function mirrorPart(
    { body, part }: IAutoMovieBodySet.IPart,
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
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

  function refuse(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    reason: string,
    fix: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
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
