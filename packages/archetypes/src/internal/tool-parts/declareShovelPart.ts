import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeShovel } from "../../models/props/tool/AutoMovieArchetypeShovel";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { shaftPiece } from "./shaftPiece";

type Measure = IObjectPart.Measure;

/** Estimated sizes of the blade and the grip, metres. */
const DETAIL = {
  bladeHeight: 0.29,
  gripHeight: 0.1,
  sheet: 0.002,
  dish: 0.025,
  step: 0.015,
} as const;

/** The yoke of the grip, of the shaft's diameter, and its bridge, of the room below the bar. */
const YOKE = { arm: 0.4, depth: 0.5, bridge: 0.3 } as const;

/** A shovel on the edge of its dished blade, with a tread for the foot and a D grip on top. */
export function declareShovelPart(
  params: AutoMovieArchetypeShovel.IPartParams,
  reference: typeof AutoMovieArchetypeShovel.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, ...DETAIL }, params, [
    params.handle, params.forkHeight, params.armThickness, params.armDepth, params.barDiameter,
  ]);
  const { width, length, crossbar, shaftDiameter, bladeHeight, gripHeight, sheet, dish, step } =
    size;
  const bend: Measure = { dimension: "dishRadius" };
  const side: Measure = { dimension: "dishAngle" };
  const radius: Measure = scaled<string>(0.5, shaftDiameter);
  const neck: Measure = difference<string>(length, gripHeight);
  const barDiameter = params.barDiameter ?? shaftDiameter;
  const barRadius = scaled<string>(0.5, barDiameter);
  const bar: Measure = difference<string>(length, barRadius);
  const bridge: Measure = params.forkHeight ?? scaled<string>(
    YOKE.bridge,
    difference<string>(gripHeight, barDiameter),
  );
  const arm: Measure = params.armThickness ?? scaled<string>(YOKE.arm, shaftDiameter);
  const thick: Measure = params.armDepth ?? scaled<string>(YOKE.depth, shaftDiameter);
  const armLow: Measure = sum<string>(neck, bridge);
  const armHeight: Measure = difference<string>(bar, armLow);
  const armAt = (sign: 1 | -1): IObjectPart.Point => [
    scaled<string>(scaled<string>(0.5, sign), difference<string>(crossbar, arm)),
    sum<string>(armLow, scaled<string>(0.5, armHeight)),
    0,
  ];
  const tread: Measure = sum<string>(step, dish);
  const shaft = shaftPiece(bladeHeight, neck, radius, "wood");
  const handle = fitHandle(
    params.handle,
    { at: [0, bladeHeight, 0] },
    {
      pieces: {
        shaft: shaft.piece,
        bridge: boxPiece([crossbar, bridge, thick], {
          matter: "wood",
          at: [0, sum<string>(neck, scaled<string>(0.5, bridge)), 0],
        }),
        armLeft: boxPiece([arm, armHeight, thick], { matter: "wood", at: armAt(1) }),
        armRight: boxPiece([arm, armHeight, thick], { matter: "wood", at: armAt(-1) }),
        bar: rodPiece(barRadius, crossbar, {
          matter: "wood",
          at: [0, bar, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        }),
      },
      sites: {
        grip: bodyGrip(
          [0, bar, 0],
          "x+y",
          difference<string>(crossbar, scaled<string>(2, arm)),
          barRadius,
          { matter: "wood" },
        ),
        supportGrip: shaft.grip,
      },
    },
  );
  const shovel = declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        blade: turnedPiece(
          [
            { y: 0, radius: bend, bore: difference<string>(bend, sheet) },
            { y: bladeHeight, radius: bend, bore: difference<string>(bend, sheet) },
          ],
          {
            matter: "steel",
            at: [0, 0, bend],
            arc: { from: difference<string>(-90, side), to: sum<string>(-90, side) },
          },
        ),
        tread: boxPiece([width, scaled<string>(2, sheet), tread], {
          matter: "steel",
          at: [
            0,
            difference<string>(bladeHeight, sheet),
            scaled<string>(0.5, difference<string>(dish, step)),
          ],
        }),
        ...handle.pieces,
      },
      [
        [/^bar$/, ROUND_DRESSES.contouredGrip],
        [/^shaft$/, ROUND_DRESSES.bar],
        [/^(?:bridge|armLeft|armRight|tread)$/, JOINERY_DRESSES.board],
      ],
    ),
    components: handle.components,
    sites: {
      face: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width, depth: sheet },
        matter: "steel",
      },
      step: {
        at: [0, bladeHeight, scaled<string>(0.5, difference<string>(dish, step))],
        surface: { type: "rectangle", width, depth: tread },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
  // The line from the middle of the dish to its lip slopes at half the
  // angle swept by the radius between those points.
  return passedOn(shovel, {
    bindings: { halfWidth: scaled<string>(0.5, width), dishDepth: dish },
    draw: {
      family: "shovel",
      units: {
        halfWidth: "m", dishDepth: "m", dishSlope: "degrees", dishAngle: "degrees", dishRadius: "m",
      },
      laws: {
        dishSlope: { type: "inclination", run: "halfWidth", rise: "dishDepth" },
        dishAngle: { operator: "*", left: 2, right: { dimension: "dishSlope" } },
        dishRadius: { type: "incline", projection: "halfWidth", axis: "across", angle: "dishAngle" },
      },
    },
  });
}
