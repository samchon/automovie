import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { MEASURE } from "../authored-measures/MEASURE";
import { revolverCylinder } from "../firearm-geometry/revolverCylinder";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { caughtUntil } from "../rig-ties/caughtUntil";
import type { IHandgunSizes } from "./IHandgunSizes";
import { gunTrigger } from "./gunTrigger";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** The cylinder's chambers, the first under the hammer and the second beside the gate. */
const CHAMBERS: number = 6;
const PITCH: Measure = MEASURE.over(360, CHAMBERS);

/**
 * A revolver on the base of its grip, the backstrap at `z = 0`.
 *
 * The hammer turns the cylinder on by one chamber as it is cocked and is caught at half and at
 * full cock. A round is loaded through the gate on the right into the second chamber.
 *
 * @param load The mass of its five rounds, kilograms; omission leaves the chambers empty. The chamber
 *   under the hammer stays empty.
 */
export function revolverPart(
  size: IHandgunSizes & { readonly barrel: Measure },
  build: AutoMovieArchetypeHandgun.IBuild,
  load: Measure | undefined,
): IObjectPart {
  const { chamber, cylinder, door, strap, post, hammerTravel } = build;
  const { height, gripDepth, barrel } = size;
  const half: Measure = times(0.5, size.width);
  const line: Measure = less(height, build.bore);
  const muzzle: Measure = less(size.length, build.tip);
  const breech: Measure = less(muzzle, barrel);
  const back: Measure = less(breech, cylinder);
  const axle: Measure = less(line, chamber);
  const tall: Measure = less(line, build.bore);
  const hand: Measure = times(0.5, gripDepth);
  const trigger = gunTrigger(
    { y: less(tall, build.trigger.drop), z: size.triggerReach },
    size.triggerTravel,
    build.trigger,
  );

  /** The hammer's angle by the way of its spur along the arc, degrees. */
  const cocked = (way: number): Measure => times(MEASURE.over(180, Math.PI), MEASURE.over(way, build.spur));
  const full: Measure = cocked(hammerTravel.full);

  // A trough on the right of the frame leads a round into the chamber beside it.
  const loadingX: Measure = times(times(-1, chamber), MEASURE.sine(PITCH));
  const loadingY: Measure = plus(axle, times(chamber, MEASURE.cosine(PITCH)));
  const reach: Measure = times(0.5, door.height);
  const flank: Measure = plus(loadingX, reach);
  const cheek = (from: Measure, to: Measure): IObjectPart.IPiece =>
    boxPiece([plus(flank, half), less(to, from), back], {
      matter: "steel",
      at: [times(0.5, less(flank, half)), times(0.5, plus(from, to)), times(0.5, back)],
    });
  const strapHeight: Measure = less(plus(build.bore, chamber), half);
  const roundLength: Measure = times(build.cartridge.length, cylinder);
  const spur: IObjectPart.Point = [0, height, times(-1, build.tip)];
  const wheel = { matter: "steel", on: "cylinder" } as const;
  const gate = { matter: "steel", on: "gate" } as const;
  return {
    fixed: Object.fromEntries(
      Array.from({ length: CHAMBERS }, (_, k): [string, IObjectPart.IPlaced] => [
        `bore${k + 1}`,
        { on: "cylinder", at: [0, axle, back], turns: [{ axis: "z", degrees: times(k, PITCH) }] },
      ]),
    ),
    pieces: {
      grip: boxPiece([build.grip, tall, gripDepth], {
        matter: "wood",
        at: [0, times(0.5, tall), hand],
      }),
      frame: boxPiece([less(half, flank), build.frame, back], {
        matter: "steel",
        at: [times(0.5, plus(half, flank)), line, times(0.5, back)],
      }),
      "frame-over": cheek(plus(loadingY, reach), plus(line, times(0.5, build.frame))),
      "frame-under": cheek(less(line, times(0.5, build.frame)), less(loadingY, reach)),
      strap: boxPiece([strap.width, strapHeight, plus(cylinder, strap.lap)], {
        matter: "steel",
        at: [
          0,
          less(plus(line, times(0.5, build.frame)), times(0.5, strapHeight)),
          plus(back, times(0.5, plus(cylinder, strap.lap))),
        ],
      }),
      cylinder: {
        ...rodPiece(half, cylinder, {
          ...wheel,
          at: [0, axle, plus(back, times(0.5, cylinder))],
          // Its local Z lies along the gun's X and its local X up.
          turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
        }),
        drawing: revolverCylinder(build, "y"),
      },
      ...(load !== undefined
        ? Object.fromEntries(
            Array.from({ length: CHAMBERS - 1 }, (_, k) => [
              `round${k + 2}`,
              rodPiece(times(build.cartridge.radius, build.chambers), roundLength, {
                matter: "steel",
                on: `bore${k + 2}`,
                kg: MEASURE.over(load, less(CHAMBERS, 1)),
                at: [0, chamber, times(0.5, roundLength)],
                turn: OBJECT_TURNS.Y_TO_POS_Z,
              }),
            ]),
          )
        : {}),
      barrel: rodPiece(build.barrel, barrel, {
        matter: "steel",
        bore: times(0.5, build.revolverBore),
        at: [0, line, plus(breech, times(0.5, barrel))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      "front-sight": boxPiece([post.width, less(build.bore, times(post.foot, build.barrel)), post.length], {
        matter: "steel",
        at: [
          0,
          plus(line, times(0.5, plus(build.bore, times(post.foot, build.barrel)))),
          less(plus(back, size.sightRadius), times(0.5, post.length)),
        ],
      }),
      hammer: rodBetween(build.hammer, [0, line, 0], spur, { matter: "steel", on: "hammer" }),
      gate: boxPiece([door.thickness, door.height, door.length], {
        ...gate,
        at: [times(-1, half), loadingY, less(back, times(0.5, door.length))],
      }),
      ...trigger.pieces,
    },
    moves: {
      ...trigger.moves,
      hammer: {
        type: "hinge",
        at: [0, line, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
        range: [0, full],
      },
      cylinder: {
        type: "hinge",
        at: [0, axle, back],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        range: "endless",
      },
      gate: {
        type: "hinge",
        at: [times(-1, half), loadingY, back],
        range: [0, build.gate],
      },
    },
    sites: {
      ...trigger.sites,
      grip: bodyGrip([0, times(0.5, tall), hand], "y-z", tall, hand, { matter: "wood" }),
      hammer: {
        matter: "steel",
        on: "hammer",
        at: spur,
        surface: { type: "span", length: times(2, build.hammer), radius: build.hammer },
      },
      cylinder: {
        ...wheel,
        at: [0, axle, back],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "round", radius: half },
      },
      gate: {
        ...gate,
        at: [less(times(-0.5, door.thickness), half), loadingY, less(back, times(0.5, door.length))],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "rectangle", width: door.length, depth: door.height },
      },
      sight: {
        at: [0, plus(line, build.bore), back],
        surface: { type: "point" },
        matter: "steel",
      },
      frontSight: {
        at: [0, plus(line, build.bore), plus(back, size.sightRadius)],
        surface: { type: "point" },
        matter: "steel",
      },
      mouth: {
        at: [0, line, muzzle],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: times(0.5, build.revolverBore) },
      },
      ...Object.fromEntries(
        Array.from({ length: CHAMBERS }, (_, k): [string, IObjectPart.ISite] => [
          `chamber${k + 1}`,
          {
            on: `bore${k + 1}`,
            at: [0, chamber, 0],
            turns: [{ axis: "z", degrees: times(times(-1, k), PITCH) }, { axis: "x", degrees: -90 }],
            surface: { type: "round", radius: times(0.5, build.chambers) },
          },
        ]),
      ),
    },
    rig: {
      couplings: [
        caughtUntil<string>("hammer", "trigger", times(build.release, size.triggerTravel), [
          cocked(hammerTravel.half),
          full,
        ]),
        {
          // The hand on the hammer pushes the next tooth of the ratchet, and slides back over
          // it when the hammer falls.
          type: "table",
          id: "cylinderHand",
          leader: { of: "hammer" },
          follower: { of: "cylinder" },
          rows: [
            { leader: 0, follower: 0 },
            { leader: full, follower: PITCH },
          ],
          oneWay: { toward: "greater", pitch: PITCH },
        },
      ],
    },
  };
}
