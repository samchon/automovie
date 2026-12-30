import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { caughtUntil } from "../rig-ties/caughtUntil";
import type { StagePeriodGunConstructionDimension } from "../stage-prop-geometry/StagePeriodGunConstructionDimension";
import { cordOf } from "../yielding-parts/cordOf";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import type { IMatchlockSizes } from "./IMatchlockSizes";

type Measure = IAutoMovieModelDeclaration.IBind<number, StagePeriodGunConstructionDimension>;

/**
 * A matchlock's lock on the right of the breech, toward `-X`: the pan, the
 * serpentine that turns behind it and the match in the serpentine's upper jaw,
 * which rests lowered to the pan and trails its cord behind. The sear catches
 * the raised serpentine until the gun's joint `trigger` lets it go.
 *
 * @param breech The breech's place along the gun.
 * @param sizes Its sizes.
 * @param colors The colors of its parts and of the match.
 * @param freed The last travel of `trigger` at which the sear holds, metres.
 */
export function declareMatchlock(
  breech: Measure,
  sizes: Readonly<IMatchlockSizes>,
  colors: Readonly<Record<"lock" | "cord", string>>,
  freed: Measure,
): IFirearmMechanism<
  AutoMovieArchetypeStageMatchlock.Lock,
  StagePeriodGunConstructionDimension
> {
  const steel: string = colors.lock;
  const pivot = {
    part: null,
    offset: { x: scaled<never>(-1, sizes.side), z: difference<StagePeriodGunConstructionDimension>(breech, sizes.behind) },
  } as const;
  const jaw = { part: "serpentine", align: { y: "max" } } as const;
  return {
    parts: [
      {
        id: "pan",
        color: steel,
        shape: { type: "box", ...sizes.pan },
      },
      {
        id: "serpentine",
        color: steel,
        shape: {
          type: "box",
          ...sizes.arm,
          height: sizes.serpentine,
        },
      },
      {
        id: "match",
        color: colors.cord,
        shape: {
          type: "strut",
          radius: sizes.cord,
          from: jaw,
          to: { part: "pan", offset: { x: scaled<never>(-1, sizes.burn.side), y: sizes.burn.up } },
        },
      },
      {
        id: "cord",
        ...cordOf(sizes.matter, ["jaw"]),
        color: colors.cord,
        shape: {
          type: "strut",
          radius: sizes.cord,
          from: jaw,
          to: { ...jaw, offset: { y: scaled<never>(-1, sizes.sag), z: scaled<never>(-1, sizes.tail) } },
        },
      },
    ],
    fits: [{ parts: ["serpentine", "match", "cord"], depth: sizes.cord }],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            x: scaled<never>(-1, sizes.panSide),
            y: sizes.panRise,
            z: sum<StagePeriodGunConstructionDimension>(breech, sizes.panAhead),
          },
        },
        child: { part: "pan" },
      },
      { parent: pivot, child: { part: "serpentine" } },
    ],
    joints: [
      {
        id: "cock",
        kind: "hinge",
        at: {
          ...pivot,
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: sizes.cock,
        carries: ["serpentine", "match", "cord"],
        rides: null,
      },
    ],
    sites: [
      ...(sizes.matter === undefined ? [] : [{ id: "jaw" as const, at: jaw }]),
      { id: "pan", at: { part: "pan", align: { y: "max" } } },
      {
        id: "serpentine",
        at: {
          part: "serpentine",
          align: { x: "min" },
          offset: { y: difference(sizes.thumb, scaled(0.5, sizes.serpentine)) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "match",
        at: {
          part: "match",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    rig: {
      couplings: [caughtUntil("cock", "trigger", freed, [sizes.cock])],
    },
  };
}
