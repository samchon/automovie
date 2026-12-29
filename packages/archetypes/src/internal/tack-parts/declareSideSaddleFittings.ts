import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { aheadFrame } from "../part-templates/aheadFrame";
import { frontEdgeSeat } from "../part-templates/frontEdgeSeat";
import { jointedRods } from "../part-templates/jointedRods";
import type { ITackBearer } from "./ITackBearer";
import { declareStirrupFitting } from "./declareStirrupFitting";
import { placeOnBack } from "./placeOnBack";

/**
 * A side saddle with one stirrup on the near side.
 *
 * The right thigh lies over the fixed head, which rises just left of the spine, and the left
 * one presses up under the leaping head. The rider sits facing left behind the fixed head, from
 * the near edge back past the spine.
 */
export function declareSideSaddleFittings(
  bearer: ITackBearer,
  saddle: AutoMovieArchetypeEquid.ISideSaddle,
): readonly IQuadrupedFitting[] {
  const { figure, fit } = bearer;
  const { near, rise, seatSize, seatWidth, saddleMass, stirrupDrop } = saddle;
  const own = fit.side;
  const { thickness } = own;
  /** A place from the middle of the front edge of the seat's top. */
  const place = (x: number, y: number, z: number): IStandingBodies.Point =>
    placeOnBack(figure, x, thickness + y, seatSize / 2 + z);
  const [from, to] = [own.leapingFrom, own.leapingTo];
  const run = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  const [low, high] = [place(from.x, from.y, from.z), place(to.x, to.y, to.z)];
  return [
    {
      asymmetric: true,
      on: {
        trunk: {
          solids: {
            saddle: {
              shape: { type: "box", width: seatWidth, height: thickness, depth: seatSize },
              at: placeOnBack(figure, 0, thickness / 2, 0),
              material: "leather",
              weight: { type: "measured", kg: saddleMass },
            },
            ...jointedRods(
              "fixedHead",
              [place(near, 0, own.fixedFrom), place(near, rise, own.fixedTo)],
              own.fixed,
              "leather",
            ),
            ...jointedRods("leapingHead", [low, high], own.leaping, "leather"),
          },
          sites: {
            seat: frontEdgeSeat(
              place(seatWidth / 2, 0, own.fixedFrom - seatSize / 2),
              seatSize / 2,
              seatWidth / 2 + own.spine,
              // Facing the animal's left.
              [0, Math.SQRT1_2, 0, Math.SQRT1_2],
            ),
            fixedHead: {
              at: place(near, rise, own.fixedTo),
              turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
              surface: { type: "span", length: own.hold, radius: own.fixed },
            },
            leapingHead: {
              at: place(from.x + run.x / 2, from.y + run.y / 2, from.z + run.z / 2),
              turn: from.z < to.z
                ? aheadFrame(low, high, "down")
                : aheadFrame(high, low, "down"),
              surface: {
                type: "span",
                length: M.root(
                  M.plus(...[run.x, run.y, run.z].map((side) => M.times(side, side))),
                ),
                radius: own.leaping,
              },
            },
          },
        },
      },
    },
    declareStirrupFitting(bearer, "left", saddle, thickness - stirrupDrop, own.bar),
  ];
}
