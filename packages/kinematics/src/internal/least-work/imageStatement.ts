import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingScalar,
  IAutoMovieStagingValue,
  IAutoMovieSurfacePlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStatementAtom } from "../staging-reading/IStatementAtom";
import type { PlainStatement } from "../staging-reading/PlainStatement";
import { directionSigns } from "../staging-reading/directionSigns";
import { listAtoms } from "../staging-reading/listAtoms";
import { mapStatement } from "../staging-reading/mapStatement";
import { mirrorLean } from "../staging-reading/mirrorLean";
import { mirrorLegs } from "../staging-reading/mirrorLegs";
import { mirrorTie } from "../staging-reading/mirrorTie";
import { scaleScalar } from "../staging-reading/scaleScalar";
import type { IProblemImage } from "./IProblemImage";
import { imageValue } from "./imageValue";
import { mapDirection } from "./mapDirection";

/**
 * Turn the numbers of a statement into those of its image, or give `null` when one has none.
 *
 * Every frame is mirrored here, those of the world too, so every number in the axes of a
 * frame changes with it. Names stay, because they are written as numbers by the image.
 */
export function imageStatement(
  one: IAutoMovieResolvedStatement,
  { hand, side, bodies }: IProblemImage,
): PlainStatement | null {
  const uses: Map<string, IAutoMovieResolvedCoordinateUse[]> = new Map();
  for (const atom of listAtoms(one))
    if (atom.type === "coordinate")
      uses.set(atom.path.join("."), [...(uses.get(atom.path.join(".")) ?? []), atom.use]);
  const spun = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(
    side,
    { x, y, z },
  );
  const turned = (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion => ({
    ...spun(rotation),
    w: rotation.w,
  });
  const over = (part: number): 1 | -1 => (hand < 0 && part !== 0 ? -1 : 1);
  // What becomes of the numbers of a place in the axes of any frame.
  const signs: IAutoMovieVector3 = {
    x: over(side.x),
    y: over(side.y),
    z: over(side.z),
  };
  let whole: boolean = true;
  const image: PlainStatement = mapStatement(one.statement, [], (
    { field, value, segments, owners }: IStatementAtom,
  ): unknown => {
    switch (field.type) {
      case "vector":
        return field.holds === "spin" ? spun(value as IAutoMovieVector3) : mapDirection(hand, side, value as IAutoMovieVector3);
      case "rotation":
        return turned(value as IAutoMovieQuaternion);
      case "transform": {
        const { position, rotation } = value as IAutoMovieRigidTransform;
        return { position: mapDirection(hand, side, position), rotation: turned(rotation) };
      }
      case "directions":
        return imageHold(value as AutoMovieResolvedNumbers<IAutoMovieDirections>);
      case "values":
        return (value as readonly AutoMovieResolvedNumbers<IAutoMovieStagingValue>[]).map((
          own,
          index: number,
        ) => {
          const factor: number = factorOf(uses.get(segments.join("."))?.[index]);
          return { ...own, value: imageValue(factor, own.value), ...(own.rate === undefined ? {} : { rate: imageValue(factor, own.rate) }) };
        });
      case "bounds":
        return imageBounds(value as IBounds, measured([...segments.slice(0, -1), "measure"], owners.at(-1)!["measure"] as { readonly type: string; readonly of?: unknown }));
      case "number":
        if (owners.some(({ type }): boolean => type === "along"))
          return imageValue(mirrorLean({ hand, signs }, segments), value as number);
        if (segments.at(-1) === "change")
          return imageValue(factorAt([...segments.slice(0, -3), "coordinate"]), value as number);
        return segments[0] === "course" && segments[1] === "rate" ? imageValue(factorAt(["course", "coordinate"]), value as number) : value;
      case "value":
        if (field.sided !== true) return value;
        if (owners[1]!["on"] === undefined)
          return mirrorLegs(signs, value as readonly IAutoMovieMotionTrajectory.ILeg[]);
        return imagePlace(value as IAutoMovieSurfacePlace);
      // A record, a list, a union and an end are walked into, and a name or a time is the same in the image.
      case "body":
      case "coordinate":
      case "duration":
      case "frame":
      case "interval":
      case "list":
      case "measure":
      case "moment":
      case "part":
      case "predicate":
      case "record":
      case "scalar":
      case "set":
      case "statement":
      case "union":
      case "until":
      case "window":
        return value;
    }
  });
  const tied: PlainStatement = image.type !== "coupling"
    ? image
    : {
        ...image,
        tie: mirrorTie(image.tie, (member, path) => ({
          member,
          factor: member.type === "direction"
            ? directionSigns({ hand, signs })[member.direction]
            : factorAt(["tie", ...path, "coordinate"]),
          offset: 0,
        })),
      };
  return whole ? tied : null;

  function imagePlace(
    { along, across, unit }: IAutoMovieSurfacePlace,
  ): IAutoMovieSurfacePlace {
    return {
      along: imageValue(signs.x, along),
      ...(across !== undefined && { across: imageValue(signs.z, across) }),
      ...(unit !== undefined && { unit }),
    };
  }

  function factorAt(path: AutoMovieGeometryRigReadingOperations.ReadingPath): number {
    return factorOf(uses.get(path.join("."))?.[0]);
  }

  /** One factor for all parts of a share. Parts that change in unlike ways have no common image. */
  function factorOf(use: IAutoMovieResolvedCoordinateUse | undefined): number {
    const own: Float64Array | undefined = use === undefined
      ? undefined
      : bodies.get(use.body)?.factors;
    if (use === undefined || own === undefined) return 1;
    const factors: ReadonlySet<number> = new Set(
      Array.from(
        use.coordinates,
        (coordinate: number): number => own[coordinate] ?? 1,
      ),
    );
    if (factors.size > 1) whole = false;
    return [...factors][0] ?? 1;
  }

  function measured(
    path: AutoMovieGeometryRigReadingOperations.ReadingPath,
    measure: { readonly type: string; readonly of?: unknown },
  ): number {
    if (measure.type === "coordinate") return factorAt([...path, "coordinate"]);
    return measure.type === "rate"
      ? measured([...path, "of"], measure.of as { readonly type: string })
      : 1;
  }

  function imageHold(
    hold: AutoMovieResolvedNumbers<IAutoMovieDirections>,
  ): AutoMovieResolvedNumbers<IAutoMovieDirections> {
    const factors: ReturnType<typeof directionSigns> = directionSigns({
      hand,
      signs,
    });
    return Object.fromEntries(
      AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.flatMap((name) => {
        const direction = hold[name];
        return direction === undefined
          ? []
          : [[name, imageDirection(direction, factors[name])]];
      }),
    );
  }
}

/** The least and the greatest value of a measure. */
interface IBounds {
  readonly least?: AutoMovieResolvedNumbers<IAutoMovieStagingScalar>;
  readonly most?: AutoMovieResolvedNumbers<IAutoMovieStagingScalar>;
}

function imageDirection(
  direction: AutoMovieResolvedNumbers<IAutoMovieDirection>,
  factor: number,
): AutoMovieResolvedNumbers<IAutoMovieDirection> {
  if (direction.type === "held")
    return { type: "held", value: scaleScalar(direction.value, factor, 0) };
  return direction.type === "bounded"
    ? { type: "bounded", ...imageBounds(direction, factor) }
    : direction;
}

function imageBounds({ least, most }: IBounds, factor: number): IBounds {
  const [low, high] = factor < 0 ? [most, least] : [least, most];
  return {
    ...(low === undefined ? {} : { least: scaleScalar(low, factor, 0) }),
    ...(high === undefined ? {} : { most: scaleScalar(high, factor, 0) }),
  };
}
