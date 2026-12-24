import type { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import type { StagePeriodGunConstructionDimension } from "../stage-prop-geometry/StagePeriodGunConstructionDimension";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import type { IMatchlockSizes } from "./IMatchlockSizes";

/**
 * A matchlock's lock on the right of the breech, toward `-X`: the pan, the
 * serpentine that turns behind it and the match in the serpentine's upper jaw,
 * which rests lowered to the pan and trails its cord behind.
 *
 * @param breech The breech's place along the gun.
 */
export function declareMatchlock(
  breech: number,
  sizes: Readonly<IMatchlockSizes>,
): IFirearmMechanism<
  AutoMovieArchetypeStageMatchlock.Lock,
  StagePeriodGunConstructionDimension
> {
  const steel: string = sizes.steelColor;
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
        shape: { type: "box", width: 0.02, height: 0.008, depth: 0.03 },
      },
      {
        id: "serpentine",
        color: steel,
        shape: {
          type: "box",
          width: 0.008,
          height: sizes.serpentine,
          depth: 0.012,
        },
      },
      {
        id: "match",
        color: sizes.cordColor,
        shape: {
          type: "strut",
          radius: sizes.cord,
          from: jaw,
          to: { part: "pan", offset: { x: -0.002, y: 0.007 } },
        },
      },
      {
        // @todo The cord keeps this bend while the serpentine turns. The
        // compiler has no cord that yields; one hangs from the jaw in its place.
        id: "cord",
        color: sizes.cordColor,
        shape: {
          type: "strut",
          radius: sizes.cord,
          from: jaw,
          to: { ...jaw, offset: { y: -sizes.sag, z: -sizes.tail } },
        },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: -sizes.panSide, y: 0.005, z: breech + sizes.panAhead },
        },
        child: { part: "pan" },
      },
      { parent: pivot, child: { part: "serpentine" } },
    ],
    joints: [
      {
        // @todo The trigger moves nothing. The compiler has no joint that holds
        // another; one then keeps the drawn serpentine until the trigger moves.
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
      { id: "pan", kind: "socket", at: { part: "pan", align: { y: "max" } } },
      {
        id: "serpentine",
        kind: "surface",
        direction: "normal",
        at: {
          part: "serpentine",
          align: { x: "min" },
          offset: { y: 0.005 - 0.5 * sizes.serpentine },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "match",
        kind: "surface",
        direction: "along",
        at: {
          part: "match",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
  };
}
