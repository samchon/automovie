import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import { caughtUntil } from "../rig-ties/caughtUntil";
import type { StagePeriodGunConstructionDimension } from "../stage-prop-geometry/StagePeriodGunConstructionDimension";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import type { IMatchlockSizes } from "./IMatchlockSizes";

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
  breech: number,
  sizes: Readonly<IMatchlockSizes>,
  colors: Readonly<Record<"lock" | "cord", string>>,
  freed: number,
): IFirearmMechanism<
  AutoMovieArchetypeStageMatchlock.Lock,
  StagePeriodGunConstructionDimension
> {
  const steel: string = colors.lock;
  const pivot = {
    part: null,
    offset: { x: -sizes.side, z: breech - sizes.behind },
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
          to: { part: "pan", offset: { x: -sizes.burn.side, y: sizes.burn.up } },
        },
      },
      {
        // The match is a stiff cord that keeps this bend and turns with the
        // serpentine.
        id: "cord",
        color: colors.cord,
        shape: {
          type: "strut",
          radius: sizes.cord,
          from: jaw,
          to: { ...jaw, offset: { y: -sizes.sag, z: -sizes.tail } },
        },
      },
    ],
    fits: [{ parts: ["serpentine", "match", "cord"], depth: sizes.cord }],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            x: -sizes.panSide,
            y: sizes.panRise,
            z: breech + sizes.panAhead,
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
      { id: "pan", at: { part: "pan", align: { y: "max" } } },
      {
        id: "serpentine",
        at: {
          part: "serpentine",
          align: { x: "min" },
          offset: { y: sizes.thumb - 0.5 * sizes.serpentine },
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
