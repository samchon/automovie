import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { sweptSkin } from "./sweptSkin";

type Measure = IObjectPart.Measure;

const { plus, less, times, least, over } = MEASURE;

/**
 * Density of the shell with the boards and the empty room in it, kg/m³. With it the
 * reference mouse has its reference mass.
 */
const HOUSING: number = 380;

/** The part of its height at the front that the slope under the buttons is thick. */
const SLOPE: number = 0.8;

/** A mouse whose buttons and wheel point `+Z`, its left button toward `+X`. */
export function declareMousePart(
  params: AutoMovieArchetypeComputerMouse.IPartParams,
  reference: typeof AutoMovieArchetypeComputerMouse.REFERENCE.mouse,
  build: AutoMovieArchetypeComputerMouse.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { width, length, height, wheelRadius, wheelWidth, clickTravel } = size;
  const { heel, plates, nose, flank, hold, palm, slide, wheel } = build;
  const { back, front, finger } = plates;

  // The plates and the shell under them fall evenly from the back section to the front one.
  const middle: Measure = times(0.5, plus(back.z, front.z));
  const run: Measure = less(front.z, back.z);
  const top = (z: number): Measure =>
    times(plus(back.height, over(times(less(front.height, back.height), less(z, back.z)), run)), height);
  const along: Measure = times(run, length);

  // Boxes stand in for the shell. Those of the nose lie inside the skin that high detail draws.
  const rear: Measure = times(0.5, times(plus(back.z, heel[0]!.z), length));
  const skin = [...heel, back, front, nose].map(({ z, side, top: flat, height: tall }) => {
    const right = [
      ...flank.map((at) => [plus(times(at.side, side), times(at.top, flat)), at.height] as const),
      [flat, 1] as const,
    ];
    return {
      at: less(times(z, length), rear),
      outline: [
        ...right,
        ...right.map(([x, y]) => [times(-1, x), y] as const).reverse(),
      ].map(([x, y]) => [times(x, width), times(less(times(y, tall), 0.5), height)] as const),
    };
  });
  const narrow: Measure = flank.reduce<Measure>(
    (edge, at) => least(edge, plus(times(at.side, front.side), times(at.top, front.top))),
    front.top,
  );
  const inside: Measure = times(2, times(narrow, width));
  const sunk: Measure = times(times(SLOPE, front.height), height);

  const inner: Measure = times(times(0.5, wheel.slot), wheelWidth);
  const plate: Measure = times(plates.thickness, height);
  const ends = [back, front];
  const button = (side: 1 | -1): IObjectPart.IPiece => {
    const sections = ends.map(({ z, height: share, top: edge }) => {
      const low: Measure = plus(times(share, height), clickTravel);
      const high: Measure = plus(low, plate);
      const outer: Measure = times(times(side, edge), width);
      const slot: Measure = times(side, inner);
      const outline = [
        [slot, low],
        [outer, low],
        [outer, plus(low, times(0.5, plate))],
        [times(times(side, plates.shoulder), width), high],
        [slot, high],
      ] as const;
      return { at: times(z, length), outline: side === 1 ? outline : [...outline].reverse() };
    });
    return {
      matter: "plastic",
      on: side === 1 ? "leftClick" : "rightClick",
      shape: {
        type: "loft",
        outer: sections.map(({ at, outline }) => outline.map(([x, y]) => ({ x, y, z: at }))),
      },
      drawing: sweptSkin("z", sections),
    };
  };

  const axle: IObjectPart.Point = [
    0,
    plus(top(wheel.along), clickTravel, plate, times(less(wheel.proud, 1), wheelRadius)),
    times(wheel.along, length),
  ];
  const push = (side: 1 | -1): IObjectPart.ISite => ({
    at: [
      times(times(side, finger.across), width),
      plus(top(finger.along), clickTravel, plate),
      times(finger.along, length),
    ],
    surface: { type: "point" },
    matter: "plastic",
    on: side === 1 ? "leftClick" : "rightClick",
  });
  const click = (side: 1 | -1): IObjectPart.IMove => ({
    type: "slide",
    range: [0, clickTravel],
    at: push(side).at!,
    turn: OBJECT_TURNS.Y_TO_NEG_Y,
  });
  return declareObjectPart({
    kg,
    pieces: {
      shell: {
        ...boxPiece([width, height, times(less(back.z, heel[0]!.z), length)], {
          matter: "plastic",
          kgPerM3: HOUSING,
          at: [0, times(0.5, height), rear],
        }),
        drawing: sweptSkin("z", skin),
      },
      nose: boxPiece([inside, times(front.height, height), along], {
        matter: "plastic",
        kgPerM3: HOUSING,
        at: [0, times(times(0.5, front.height), height), times(middle, length)],
      }),
      slope: {
        matter: "plastic",
        kgPerM3: HOUSING,
        shape: {
          type: "loft",
          outer: ends.map(({ z: place, height: share }) => {
            const z: Measure = times(place, length);
            const high: Measure = less(times(share, height), clickTravel);
            const low: Measure = less(high, sunk);
            const left: Measure = times(0.5, inside);
            const right: Measure = times(-0.5, inside);
            return [
              { x: right, y: low, z }, { x: left, y: low, z },
              { x: left, y: high, z }, { x: right, y: high, z },
            ];
          }),
        },
      },
      leftPlate: button(1),
      rightPlate: button(-1),
      wheelRim: rodPiece(wheelRadius, wheelWidth, {
        matter: "rubber",
        on: "wheelTurn",
        at: axle,
        turn: OBJECT_TURNS.Y_TO_POS_X,
      }),
    },
    moves: {
      leftClick: { ...click(1), control: "leftButton" },
      rightClick: { ...click(-1), control: "rightButton" },
      wheelTurn: {
        control: "scrollWheel",
        type: "hinge",
        range: "endless",
        at: axle,
        turn: OBJECT_TURNS.Y_TO_POS_X,
      },
    },
    sites: {
      leftButtonPush: push(1),
      rightButtonPush: push(-1),
      scrollWheelGrip: {
        at: [0, plus(axle[1], wheelRadius), axle[2]],
        surface: { type: "point" },
        matter: "rubber",
        on: "wheelTurn",
      },
      grip: bodyGrip(
        [0, times(0.5, height), times(hold.along, length)],
        "z+y",
        times(hold.length, length),
        times(0.5, width),
        { matter: "plastic" },
      ),
      palmRest: {
        at: [0, height, times(palm.along, length)],
        surface: {
          type: "rectangle",
          width: times(palm.width, width),
          depth: times(palm.length, length),
        },
        matter: "plastic",
      },
      baseSlide: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: {
          type: "rectangle",
          width: times(slide.width, width),
          depth: times(slide.length, length),
        },
        matter: "plastic",
      },
    },
    rig: {
      symmetries: sidesAlike([
        ["leftButtonPush", "rightButtonPush"],
        ["leftButton", "rightButton"],
        ["leftClick", "rightClick"],
      ]),
    },
  });
}
