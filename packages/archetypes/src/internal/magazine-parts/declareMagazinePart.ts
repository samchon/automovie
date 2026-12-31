import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { turnedPiece } from "../object-parts/turnedPiece";
import { MAGAZINE_BANDS } from "../stage-prop-geometry/MAGAZINE_BANDS";
import { MAGAZINE_BUILD } from "../stage-prop-geometry/MAGAZINE_BUILD";
import { MAGAZINE_DRESS } from "../stage-prop-geometry/MAGAZINE_DRESS";
import { BOX } from "../stage-prop-geometry/BOX";
import { LOADED } from "../stage-prop-geometry/LOADED";
import { MAGAZINE_UNITS } from "../stage-prop-geometry/MAGAZINE_UNITS";
import { MAGAZINE_REFERENCE } from "../stage-prop-geometry/MAGAZINE_REFERENCE";
import { MAGAZINE_ROUND } from "../stage-prop-geometry/MAGAZINE_ROUND";
import { magazineRoundForm } from "../stage-prop-geometry/magazineRoundForm";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { magazineBox } from "./magazineBox";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

/**
 * A box magazine on its base plate at the origin, its feed lips on top and its front toward `+Z`.
 *
 * Its follower goes down along the slope of the upper half, with the topmost round of a full one.
 */
export function declareMagazinePart(
  params: AutoMovieArchetypeMagazine.IPartParams,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeMagazine.Kind = params.kind ?? "pistol";
  const loaded: boolean = params.loaded ?? false;
  const published = MAGAZINE_BANDS[kind] as Required<(typeof MAGAZINE_BANDS)["pistol"]>;
  const { size, kg } = ownSizes(
    {
      length: publishedSize(published.length),
      width: publishedSize(published.width),
      depth: publishedSize(published.depth),
      mass: publishedSize(published.mass),
      ...MAGAZINE_REFERENCE[kind],
    },
    params,
    [params.upperCurve],
  );
  const { length, width, wall, basePlate, curve, lip, lipLength, front, follower } = size;
  const upperCurve: Measure = params.upperCurve ?? times(0.25, curve);
  const { rounds: load, ...shown } = MAGAZINE_ROUND[kind];
  const { roundDiameter, roundLength, noseLength } = ownSizes(shown, params).size;
  const rounds: Measure = loaded ? (params.rounds ?? load) : 0;

  /** Front to back, the same at every height. */
  const deep: Measure = less(size.depth, curve);
  const half = { x: less(times(0.5, width), size.flange), z: times(0.5, deep) };
  const inner = { x: times(2, less(half.x, wall)), z: less(deep, times(2, wall)) };
  const rim: Measure = less(length, wall);
  const waist: Measure = times(0.5, length);
  const brim: Measure = less(rim, front);
  const foot: Measure = times(0.5, curve);
  const top: Measure = times(-1, foot);
  const bent: Measure = plus(top, upperCurve);
  /** How far the upper half bends forward for each metre down. */
  const slope: Measure = over(upperCurve, less(rim, waist));
  const bend = (depth: Measure): Measure => plus(top, times(depth, slope));

  const radius: Measure = times(0.5, roundDiameter);
  const tipDiameter: Measure = params.tipDiameter ?? times(0.2, roundDiameter);
  const tip: Measure = times(0.5, tipDiameter);
  const { nose } = { ...MAGAZINE_BUILD, ...params.build };
  const mouth: Measure = less(roundLength, noseLength);
  /** What stands over the follower: the drop, and the topmost round of a full magazine. */
  const above: Measure = loaded ? plus(size.followerDrop, roundDiameter) : size.followerDrop;
  const seat: Measure = less(rim, above);
  const press: IObjectPart.Point = [0, seat, bend(above)];
  /** The rear end of the follower's top, at the rear wall. */
  const heel: IObjectPart.Point = [0, seat, plus(less(bend(above), half.z), wall)];

  const shell = { matter: "plastic" } as const;
  const pressed = { matter: "plastic", on: "follower" } as const;
  const upright: Measure = plus(brim, times(0.5, front));
  const rear: Measure = plus(less(top, half.z), times(0.5, lipLength));
  const sides = (toward: 1 | -1, name: "left" | "right"): Record<string, IObjectPart.IPiece> => ({
    [`${name}Wall`]: boxPiece([wall, front, lipLength], {
      ...shell,
      at: [times(toward, less(half.x, times(0.5, wall))), upright, rear],
    }),
    [`${name}Lip`]: boxPiece([plus(wall, lip), wall, lipLength], {
      ...shell,
      at: [
        times(toward, less(half.x, times(0.5, plus(wall, lip)))),
        plus(rim, times(0.5, wall)),
        rear,
      ],
    }),
  });
  const filled: Measure = less(waist, basePlate);
  const pieces: Readonly<Record<string, IObjectPart.IPiece>> = {
    basePlate: boxPiece([width, basePlate, deep], {
      ...shell,
      at: [0, times(0.5, basePlate), foot],
    }),
    ...magazineBox(half, wall, [
      [basePlate, foot],
      [waist, bent],
      [brim, bend(front)],
    ]),
    backWall: boxPiece([inner.x, front, wall], {
      ...shell,
      at: [0, upright, plus(less(top, half.z), times(0.5, wall))],
    }),
    ...sides(1, "left"),
    ...sides(-1, "right"),
    follower: boxPiece([inner.x, follower, inner.z], {
      ...pressed,
      at: [0, less(seat, times(0.5, follower)), bend(plus(above, times(0.5, follower)))],
    }),
    ...(loaded
      ? {
          // The rounds below stand for all of them, which no one sees in the closed box.
          rounds: boxPiece([inner.x, filled, inner.z], {
            matter: "steel",
            kg: rounds,
            at: [0, plus(basePlate, times(0.5, filled)), times(0.5, plus(foot, bent))],
          }),
          round: {
            ...turnedPiece(
              [
                { y: 0, radius },
                { y: mouth, radius },
                {
                  y: plus(mouth, times(nose.along, noseLength)),
                  radius: plus(times(nose.closed, tip), times(less(1, nose.closed), radius)),
                },
                { y: roundLength, radius: tip },
              ],
              {
                matter: "steel",
                drawn: true,
                on: "follower",
                at: [0, plus(seat, radius), heel[2]],
                turn: OBJECT_TURNS.Y_TO_POS_Z,
              },
            ),
            drawing: magazineRoundForm<string>(
              { radius, tip, length: roundLength, nose: noseLength },
              nose,
            ),
          },
        }
      : {}),
  };
  const assembly = declareObjectPart({
    ...(kg !== undefined ? { kg: plus(kg, rounds) } : {}),
    pieces: dressPieces(pieces, MAGAZINE_DRESS),
    moves: {
      follower: {
        type: "slide",
        at: press,
        facing: { out: [0, less(waist, rim), upperCurve], along: [1, 0, 0] },
        // Until its foot is where the box takes the rest of its bend.
        range: [0, less(less(seat, follower), waist)],
      },
    },
    sites: {
      follower: {
        ...pressed,
        at: press,
        surface: { type: "rectangle", width: inner.x, depth: inner.z },
      },
      column: { ...pressed, at: heel, surface: { type: "point" } },
      feed: {
        at: [0, length, top],
        surface: { type: "rectangle", width: times(2, half.x), depth: deep },
      },
      grip: bodyGrip([0, waist, bent], "y-x", less(length, basePlate), half.x, shell),
      rest: {
        ...shell,
        at: [0, 0, foot],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width, depth: deep },
      },
    },
  });
  const base = assembly.uses[assembly.base]!;
  return {
    ...assembly,
    uses: {
      ...assembly.uses,
      [assembly.base]: {
        ...base,
        bindings: {
          length, width, depth: size.depth, flange: size.flange, wall,
          lip, lipLength, front, follower, followerDrop: size.followerDrop, curve, upperCurve,
          ...(loaded && { rounds, roundDiameter, roundLength, noseLength, tipDiameter }),
        },
        draw: {
          family: "magazine",
          units: MAGAZINE_UNITS,
          constraints: loaded ? [...BOX, ...LOADED] : BOX,
          limits: {
            curve: {
              unit: "m", minimum: 0, maximum: null,
              source: "The box is straight or bends forward.",
            },
            upperCurve: {
              unit: "m", minimum: 0, maximum: "curve",
              source: "Only part of the bend lies above the middle.",
            },
            ...(loaded && {
              rounds: authoredLimit<string>("kg", "The rounds have a mass."),
              roundLength: authoredLimit<string>("m", "A round has a length."),
              roundDiameter: authoredLimit<string>("m", "A round has a diameter."),
              noseLength: authoredLimit<string>("m", "A round has a nose."),
              tipDiameter: {
                unit: "m", minimum: 0, maximum: "roundDiameter", open: "minimum",
                source: "The round narrows to its point.",
              },
            } as const),
          },
        },
      },
    },
  };
}
