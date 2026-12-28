import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";
import { OBJECT_TURNS } from "./OBJECT_TURNS";
import { tilted } from "./tilted";
import { vesselPiece } from "./vesselPiece";

/**
 * A round open vessel on the object's origin with the places every such vessel has.
 *
 * - `rest`: the underside it stands on.
 * - `inside`: the floor, on which its contents lie.
 * - `mouth`: the opening, `+Y` out of it.
 * - `edge`: the round rim.
 * - `leftGrip`, `rightGrip`: the wall between the two stations named by `held`, for two hands.
 */
export function roundVessel(vessel: {
  /** The outside from the foot to the rim, metres. */
  readonly outline: Parameters<typeof vesselPiece>[0];
  readonly wall: IObjectPart.Measure;
  readonly floor: IObjectPart.Measure;
  readonly matter: IObjectPart.Matter;

  /** The station below the held stretch of the wall; the foot when absent. */
  readonly held?: number;

  /** Height at which the vessel's foot stands; 0 when absent. */
  readonly stand?: IObjectPart.Measure;
}): {
  readonly pieces: { readonly body: IObjectPart.IPiece };
  readonly sites: Record<
    "rest" | "inside" | "mouth" | "edge" | "leftGrip" | "rightGrip",
    IObjectPart.ISite
  >;
} {
  const { outline, wall, floor, matter, held = 0, stand = 0 } = vessel;
  const foot = outline[0];
  const rim = outline[outline.length - 1]!;
  const lower = outline[held]!;
  const upper = outline[held + 1]!;
  const lift = (y: IObjectPart.Measure): IObjectPart.Measure => sum<string>(stand, y);
  const rise: IObjectPart.Measure = difference<string>(upper.y, lower.y);
  const flare: IObjectPart.Measure = {
    function: "atan",
    of: quotient<string>(difference<string>(upper.radius, lower.radius), rise),
  };
  const mean: IObjectPart.Measure = scaled<string>(
    0.5,
    sum<string>(lower.radius, upper.radius),
  );
  const grip = (side: 1 | -1): IObjectPart.ISite => ({
    at: [
      scaled<string>(side, mean),
      lift(sum<string>(lower.y, scaled<string>(0.5, rise))),
      0,
    ],
    // The wall's outward side leans down by the angle at which it flares.
    turn: tilted("z", scaled<string>(-side, sum<string>(90, flare))),
    surface: {
      type: "rectangle",
      width: scaled<string>(0.6, rise),
      depth: scaled<string>(0.5, mean),
    },
    matter,
  });
  return {
    pieces: {
      body: vesselPiece(outline, wall, floor, { matter, at: [0, stand, 0] }),
    },
    sites: {
      rest: {
        at: [0, stand, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: foot.radius },
        matter,
      },
      inside: {
        at: [0, lift(floor), 0],
        surface: { type: "round", radius: difference<string>(foot.radius, wall) },
        matter,
      },
      mouth: {
        at: [0, lift(rim.y), 0],
        surface: { type: "round", radius: difference<string>(rim.radius, wall) },
      },
      edge: {
        at: [0, lift(rim.y), 0],
        surface: {
          type: "round",
          radius: difference<string>(rim.radius, scaled<string>(0.5, wall)),
          thickness: wall,
        },
        matter,
      },
      leftGrip: grip(1),
      rightGrip: grip(-1),
    },
  };
}
