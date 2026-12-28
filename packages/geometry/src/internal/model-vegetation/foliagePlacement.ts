import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapePattern,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { identity, of } from "../rigid-transforms/transform";
import type { IGrowthTwigs } from "./IGrowthTwigs";
import { foliageCover } from "./foliageCover";
import { slerpQuaternion } from "./slerpQuaternion";

/** Measure placement once. Each copy then needs only its ordinal and its own random coordinates. */
export function foliagePlacement(
  place: IAutoMovieModelShapePattern.IScatter["place"], area: number, part: (
    id: string,
  ) => IModelPlacement,
  anchor: (a: IAutoMovieModelAnchor) => IAutoMovieTransform,
  tell?: (reason: string) => void,
): {
  frame: IAutoMovieTransform; count: number; unit: number;
  read: (index: number, u: number, v: number) => {
    frame: IAutoMovieTransform; pitch: number; turn: number; radius: number; size: number;
  };
} {
  if (place.type === "rosette") {
    const { count, pitch, divergence, radius, size } = place;
    if (
      radius.inner < 0 ||
      radius.outer < 0 ||
      (size?.inner ??
      1) <= 0 ||
      (size?.outer ??
      1) <= 0
    )
      throw new RangeError("Invalid rosette radius or size");
    const frame = identity();
    return {
      frame: anchor(place.at),
      count,
      unit: 1,
      read(i) {
        const t = count === 1 ? 0 : i / (count - 1);
        const value = (
          { inner, outer }: IAutoMovieModelShapePattern.ISpread,
        ): number => inner + (outer - inner) * t;
        return {
          frame,
          pitch: value(pitch),
          turn: divergence * i,
          radius: value(radius),
          size: size ? value(size) : 1,
        };
      },
    };
  }
  const support = part(place.part);
  const frame = support.frame;
  const common = { pitch: place.pitch, radius: 0, size: 1 };
  if (place.type === "cover") {
    const cover = foliageCover(support, place.index, area, tell);
    return {
      frame,
      count: cover.count,
      unit: 1,
      read(i, u, v) {
        return {
          ...common,
          frame: cover.at(i, u, v),
          turn: 360 * i * (3 - Math.sqrt(5)) / 2,
        };
      },
    };
  }
  const twigs: IGrowthTwigs | undefined = support.forms[0]?.twigs;
  const branches: readonly IGrowthTwigs.IBranch[] = twigs?.branches.filter(
    ({ limb, last }): boolean => place.limb === undefined ? last : limb === place.limb,
  ) ?? [];
  const { start, count } = place;
  if (
    !twigs || !branches.length ||
    start < 0 ||
    start >= 1 ||
    !Number.isSafeInteger(count) ||
    count <= 0
  )
    throw new RangeError("Copies on twigs need a growth with limbs of their kind and valid insertion positions");
  return {
    frame,
    count: branches.length * count,
    unit: place.scaled ? twigs.scale : 1,
    read(i, u, v) {
      const twig = branches[Math.floor(i / count)]!.stations;
      const j = i % count;
      const address = (start + (1 - start) * ((j + u) / count)) * (twig.length - 1);
      const k = Math.min(Math.floor(address), twig.length - 2);
      const a = twig[k]!;
      const b = twig[k + 1]!;
      const t = address - k;
      return {
        ...common,
        turn: 360 * (j + v) / count,
        frame: of(
          {
            x: a.translation.x + (b.translation.x - a.translation.x) * t,
            y: a.translation.y + (b.translation.y - a.translation.y) * t,
            z: a.translation.z + (b.translation.z - a.translation.z) * t,
          },
          slerpQuaternion(a.rotation, b.rotation, t),
        ),
      };
    },
  };
}
