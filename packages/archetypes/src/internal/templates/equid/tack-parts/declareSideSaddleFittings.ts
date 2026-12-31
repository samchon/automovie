import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { barTowards } from "../animal-parts/barTowards";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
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
  const place = (x: IStandingBodies.Measure, y: IStandingBodies.Measure, z: IStandingBodies.Measure): IStandingBodies.Point =>
    placeOnBack(figure, x, MEASURE.plus(thickness, y), MEASURE.plus(MEASURE.times(0.5, seatSize), z));
  const [from, to] = [own.leapingFrom, own.leapingTo];
  const run = { x: MEASURE.less(to.x, from.x), y: MEASURE.less(to.y, from.y), z: MEASURE.less(to.z, from.z) };
  const [low, high] = [place(from.x, from.y, from.z), place(to.x, to.y, to.z)];
  // Orient the span toward the front whichever way the head was measured.
  const sense = MEASURE.less(MEASURE.times(2, { operator: ">", left: run.z, right: 0 }), 1);
  const plan = MEASURE.root(MEASURE.plus(MEASURE.times(run.x, run.x), MEASURE.times(run.z, run.z)));
  const bearing = barTowards(
    figure.directions, "leapingHeadPlan", MEASURE.times(sense, run.z), MEASURE.times(sense, run.x), "m",
  );
  const lift = barTowards(figure.directions, "leapingHeadSlope", plan, MEASURE.times(sense, run.y), "m");
  return [
    {
      asymmetric: true,
      on: {
        trunk: {
          solids: {
            saddle: {
              shape: { type: "box", width: seatWidth, height: thickness, depth: seatSize },
              at: placeOnBack(figure, 0, MEASURE.times(0.5, thickness), 0),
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
              place(MEASURE.times(0.5, seatWidth), 0, MEASURE.less(own.fixedFrom, MEASURE.times(0.5, seatSize))),
              MEASURE.times(0.5, seatSize),
              MEASURE.plus(MEASURE.times(0.5, seatWidth), own.spine),
              // Facing the animal's left.
              [0, Math.SQRT1_2, 0, Math.SQRT1_2],
            ),
            fixedHead: {
              at: place(near, rise, own.fixedTo),
              turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
              holds: { turnX: { type: "open" } },
              surface: { type: "span", length: own.hold, radius: own.fixed },
            },
            leapingHead: {
              at: place(MEASURE.plus(from.x, MEASURE.times(0.5, run.x)),
                MEASURE.plus(from.y, MEASURE.times(0.5, run.y)), MEASURE.plus(from.z, MEASURE.times(0.5, run.z))),
              turn: {
                turns: [
                  { axis: "y", degrees: bearing.lean },
                  { axis: "x", degrees: MEASURE.times(-1, lift.lean) },
                  { axis: "y", degrees: -90 },
                  { axis: "x", degrees: 180 },
                ],
              },
              holds: { turnX: { type: "open" } },
              surface: {
                type: "span",
                length: lift.length,
                radius: own.leaping,
              },
            },
          },
        },
      },
    },
    declareStirrupFitting(bearer, "left", saddle, MEASURE.less(thickness, stirrupDrop), own.bar),
  ];
}
