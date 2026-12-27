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
import { tilted } from "../object-parts/tilted";
import { sweptSkin } from "./sweptSkin";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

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
  const [middle, run] = [0.5 * (back.z + front.z), front.z - back.z];
  const top = (z: number): Measure =>
    times(back.height + ((front.height - back.height) * (z - back.z)) / run, height);
  const [along, fall] = [
    times(run, length),
    times(back.height - front.height, height),
  ];
  const way: Measure = MEASURE.root(plus(times(along, along), times(fall, fall)));
  const level: Measure = over(along, way);
  const slope: IObjectPart.Turn = tilted("x", MEASURE.arctangent(over(fall, along)));

  // Boxes stand in for the shell. Those of the nose lie inside the skin that high detail draws.
  const rear: Measure = times(0.5 * (back.z + heel[0]!.z), length);
  const skin = [...heel, back, front, nose].map(({ z, side, top: flat, height: tall }) => {
    const right = [
      ...flank.map((at) => [at.side * side + at.top * flat, at.height] as const),
      [flat, 1] as const,
    ];
    return {
      at: less(times(z, length), rear),
      outline: [
        ...right,
        ...right.map(([x, y]) => [-x, y] as const).reverse(),
      ].map(([x, y]) => [times(x, width), times(y * tall - 0.5, height)] as const),
    };
  });
  const inside: Measure = times(
    2 * Math.min(front.top, ...flank.map((at) => at.side * front.side + at.top * front.top)),
    width,
  );
  const sunk: Measure = times(SLOPE * front.height, height);

  const inner: Measure = times(0.5 * wheel.slot, wheelWidth);
  const outer: Measure = times(back.top, width);
  const plate: Measure = times(plates.thickness, height);
  const thick: Measure = times(plate, level);
  const breadth: Measure = less(outer, inner);
  const plateX: Measure = times(0.5, plus(inner, outer));
  const button = (side: 1 | -1): IObjectPart.IPiece => {
    const across = (x: Measure): Measure => times(side, less(x, plateX));
    const outline = [
      [across(inner), times(-0.5, thick)],
      [across(outer), times(-0.5, thick)],
      [across(outer), 0],
      [across(times(plates.shoulder, width)), times(0.5, thick)],
      [across(inner), times(0.5, thick)],
    ] as const;
    return {
      ...boxPiece([breadth, thick, way], {
        matter: "plastic",
        on: side === 1 ? "leftButton" : "rightButton",
        at: [
          times(side, plateX),
          plus(top(middle), clickTravel, times(0.5, plate)),
          times(middle, length),
        ],
        turn: slope,
      }),
      drawing: sweptSkin(
        "z",
        [-0.5, 0.5].map((end) => ({
          at: times(end, way),
          outline: side === 1 ? outline : [...outline].reverse(),
        })),
      ),
    };
  };

  const axle: IObjectPart.Point = [
    0,
    plus(top(wheel.along), clickTravel, plate, times(wheel.proud - 1, wheelRadius)),
    times(wheel.along, length),
  ];
  const push = (side: 1 | -1): IObjectPart.ISite => ({
    at: [
      times(side * finger.across, width),
      plus(top(finger.along), clickTravel, plate),
      times(finger.along, length),
    ],
    surface: { type: "point" },
    matter: "plastic",
    on: side === 1 ? "leftButton" : "rightButton",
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
        ...boxPiece([width, height, times(back.z - heel[0]!.z, length)], {
          matter: "plastic",
          kgPerM3: HOUSING,
          at: [0, times(0.5, height), rear],
        }),
        drawing: sweptSkin("z", skin),
      },
      nose: boxPiece([inside, times(front.height, height), along], {
        matter: "plastic",
        kgPerM3: HOUSING,
        at: [0, times(0.5 * front.height, height), times(middle, length)],
      }),
      slope: boxPiece([inside, times(sunk, level), way], {
        matter: "plastic",
        kgPerM3: HOUSING,
        at: [
          0,
          less(less(top(middle), clickTravel), times(0.5, sunk)),
          times(middle, length),
        ],
        turn: slope,
      }),
      leftPlate: button(1),
      rightPlate: button(-1),
      wheelRim: rodPiece(wheelRadius, wheelWidth, {
        matter: "rubber",
        on: "scrollWheel",
        at: axle,
        turn: OBJECT_TURNS.Y_TO_POS_X,
      }),
    },
    moves: {
      leftButton: click(1),
      rightButton: click(-1),
      scrollWheel: {
        type: "hinge",
        range: "endless",
        at: axle,
        turn: OBJECT_TURNS.Y_TO_POS_X,
      },
    },
    sites: {
      leftButton: push(1),
      rightButton: push(-1),
      scrollWheel: {
        at: [0, plus(axle[1], wheelRadius), axle[2]],
        surface: { type: "point" },
        matter: "rubber",
        on: "scrollWheel",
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
    rig: { symmetries: sidesAlike([["leftButton", "rightButton"]]) },
  });
}
