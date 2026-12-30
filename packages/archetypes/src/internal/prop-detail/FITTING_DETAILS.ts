import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES as BUILT } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES as JOINERY } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES as ROUND } from "../detail-forms/ROUND_DRESSES";
import { edgedForm } from "../detail-forms/edgedForm";
import { framed } from "../detail-forms/framed";
import { grooves } from "../detail-forms/grooves";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { ringForm } from "../detail-forms/ringForm";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";
import { FIXTURE_DRESSES as FITTED } from "../fixture-detail/FIXTURE_DRESSES";
import { PROP_DRESSES as PROP } from "./PROP_DRESSES";

/** The skirt rolls out at the face and lens. Its straight inner edge meets the next strip. */
function seal(axis: "x" | "y", side: 1 | -1): IDetailForm.Dress {
  const profile: IDetailForm.Outline = [
    [-1, -1],
    [0.6, -1],
    [0.9, -0.96],
    [1, -0.88],
    [1, -0.8],
    [0.64, -0.67],
    [0.74, -0.12],
    [1, 0],
    [0.74, 0.12],
    [0.84, 0.7],
    [1, 0.8],
    [1, 1],
    [-1, 1],
  ];
  return slabForm(
    axis,
    profile.map(([out, z]) => {
      const along = scaled<never>(side, out);
      return axis === "x" ? [along, z] as const : [z, along] as const;
    }),
    [
      [0, 1],
      [1, 1],
    ],
  );
}

/** Finishes on the original rigid parts. All profile fractions are design choices. */
export const FITTING_DETAILS = {
  // Ribbed panels and the tracks, stops and handholds on them.
  sectionalDoor: [[/^panel$/, BUILT.panelRibs], [/^handle$/, FITTED.housing]],
  robotArm: [
    [/^plate$/, ROUND.rimmedDisc], [/^(?:shoulder|elbow)Housing$/, BUILT.flywheel],
    [/^(?:upperLink|foreLink|column)$/, BUILT.barSleeve],
    [/^leftJaw$/, BUILT.leftJaw], [/^rightJaw$/, BUILT.rightJaw],
  ],
  bellFrame: [
    [/^bell-lip$/, ROUND.ring], [/^bell-crown$/, ROUND.rimmedDisc],
    [/^(?:crossbeam|side-beam-|post-)/, JOINERY.board], [/^axle$/, BUILT.barSleeve],
  ],
  bin: [[/^lid$/, BUILT.treadY], [/^wheel-/, PROP.wheel], [/^handle$/, BUILT.grip]],
  // Cut away the underside. The full top and front lip take the foot and fingers.
  climbingHold: [[/^ledge$/, slabForm("x", [
    [-1, -1], [1, -1], [1, 1], [0.48, 1], [0.28, 0.96], [-0.32, 0.62], [-0.85, -0.24], [-1, -0.68],
  ], [[0, 1], [1, 1]])]],
  crosstie: [[/^crosstie$/, PROP.timberX]],
  crowdBarrier: [[/^foot-/, BUILT.twoGrips], [/^post-/, BUILT.cappedPost], [/^rail-/, BUILT.beadedBar]],
  drawbridge: [[/^plank$/, PROP.timberX], [/^pin$/, BUILT.barSleeve], [/^sill$/, JOINERY.board]],
  loadingTower: [[/^(?:platform|gangway|lower-floor)$/, BUILT.treadY], [/^(?:rear|front)-jamb-/, JOINERY.post]],
  ropeStanchions: [[/-base$/, FITTED.columnBase], [/-post$/, BUILT.cappedPost]],
  roundabout: [[/^platform$/, ROUND.rimmedDisc], [/^bar$/, BUILT.grip], [/^spindle$/, BUILT.barSleeve]],
  seesaw: [[/^beam$/, PROP.timberZ], [/^post$/, JOINERY.post], [/Bar$/, BUILT.twoGrips]],
  swing: [[/^seat$/, JOINERY.slatted], [/^beam$/, BUILT.beadedBar]],
  trafficCone: [[/^base$/, workedEdge("z", [[0, 0], [0.68, 0], [0.87, 0.04], [1, 0.16]])]],
  valve: [[/^bonnet$/, ROUND.ring], [/^spoke$/, BUILT.barSleeve]],

  // A rolled edge on the lining, a face seal and separate hard fittings.
  cyclingHelmet: [[/^shell-wall$/, ringForm([
    [0.66, 0], [0.94, 0.025], [1, 0.08], [1, 0.13], [0.94, 0.16],
    [1, 0.19], [1, 1], [0, 1], [0, 0.07], [0.14, 0.015],
  ])]],
  diveMask: [
    [/^lens$/, framed("z", 0.08)],
    [/^skirt-top$/, seal("x", 1)], [/^skirt-bottom$/, seal("x", -1)],
    [/^skirt-left$/, seal("y", 1)], [/^skirt-right$/, seal("y", -1)],
  ],
  laceUpShoe: [[/^(?:sole|toe-sole)$/, workedEdge("z", [[0, 0.07], [0.16, 0], [0.74, 0], [0.8, 0.04], [1, 0.04]])],
    [/^tongue$/, BUILT.tongue]],
  scubaSet: [
    [/^cylinder$/, turnedForm([[0.78, 0], [0.94, 0.012], [1, 0.04], [1, 0.9], [0.95, 0.94], [0.8, 0.97],
      [0.5, 0.99], [0.3, 0.99], [0.3, 1]])],
    [/^valve$/, ROUND.knurled], [/^second-stage$/, FITTED.dial],
  ],
  sledgehammer: [[/^handle$/, ROUND.contouredGrip], [/^head$/, PROP.timberZ]],
  stageBladeProp: [[/^grip$/, PROP.ringedGrip], [/^binding$/, ROUND.easedRing]],
  stageFittedCarrier: [[/^(?:front|rear)-wall$/, FITTED.bordered], [/^base$/, FITTED.housing]],
  stageFootwear: [[/^pull$/, BUILT.grip], [/^sole$/, FITTED.front]],
  stageJacket: [[/^zipPull$/, framed("z", 0.16)], [/^closurePath$/, BUILT.treadFront]],
  stageWeaponProp: [[/^shaft$/, BUILT.twoGrips]],
  swimFin: [[/^sole$/, BUILT.treadY], [/^roof$/, BUILT.cushionY], [/^counter$/, BUILT.cushionZ]],

  // Lens retaining rings, keys, frame mouldings and the flange at a lens mount.
  camera: [
    [/^lens$/, ringForm([[0.7, 0], [1, 0.02], [1, 0.18], [0.85, 0.2], [0.85, 0.3],
      [1, 0.32], [1, 0.79], [0.82, 0.81], [0.82, 0.9], [0.97, 0.9], [0.97, 1], [0, 1], [0, 0]])],
    [/^shutterKey$/, PROP.button], [/^body$/, FITTED.housing],
  ],
  phone: [[/^body$/, FITTED.front], [/^sideKey$/, FITTED.housing], [/^lensGlass$/, FITTED.disc]],
  radio: [[/Knob$/, ROUND.knurled], [/^talkKey$/, FITTED.housing]],
  remote: [[/^body$/, FITTED.plate], [/Cap$/, PROP.button]],
  tablet: [[/^body$/, FITTED.front], [/^topKey$/, FITTED.keyUp], [/^glass$/, FITTED.front]],

  cargoPod: [[/^hatch-grip$/, BUILT.tubeY], [/^hatch-post-/, BUILT.tubeZ]],
  plankCoffer: [[/^lid$/, framed("y", 0.03, false, [1, 9])], [/^post-/, JOINERY.post], [/^hinge-/, BUILT.barSleeve]],
  pourVessel: [[/^handle$/, ROUND.contouredGrip]],
  scenicBasket: [[/^(?:body|lid-wall|willow-panel-(?:\d+|\{panel\}))$/, ringForm([
    [1, 0], ...grooves(0.04, 0.91, 12, 0.87, 1), [1, 0.93], [0.93, 0.98], [0.7, 1],
    [0.25, 1], [0, 0.97], [0, 0],
  ])]],
  squeezeTube: [[/^cap$/, ROUND.knurled], [/^body$/, turnedForm([[0.72, 0], [0.94, 0.09], [1, 0.25], [1, 0.91], [0.62, 1]])]],
  zipperPouch: [[/^tab$/, framed("y", 0.16)], [/^(?:slider-stem|stop-)/, FITTED.housing]],

  book: [[/Cover$/, JOINERY.board], [/^(?:front|back)$/, BUILT.sheetY]],
  // Eight shallow flutes between the cardinal contact lines. The grip,
  // finger pad and touching tips retain the stated radius at every station.
  chopsticks: [[/^(?:upper|lower)$/, ribbedForm(8, [
    [0, 1], [0.16, 0.98], [0.36, 0.16], [0.5, 0], [0.64, 0.16], [0.84, 0.98],
  ], [[0, 0.87, 1], [0.17, 0.87, 1], [0.26, 0.94, 1], [1, 0.94, 1]])]],
  comb: [[/^spine$/, FITTED.housing], [/^tooth$/, edgedForm("y", "x", 0.24, [[0, 0.29], [0.12, 0.1], [0.88, 0], [1, 0]])]],
  hammock: [[/Post$/, BUILT.cappedPost], [/Bar$/, BUILT.beadedBar]],
  lighter: [[/^wheel$/, ROUND.knurled], [/^body$/, FITTED.housing], [/^valve$/, FITTED.keyUp]],
  potteryWheel: [[/^head$/, ROUND.rimmedDisc], [/^stand$/, FITTED.columnBase]],
  sculptingStand: [[/^(?:base|disc)$/, ROUND.rimmedDisc], [/^column$/, ROUND.telescope]],
  tabletopSocialProps: [
    [/^button(?:Left|Right)$/, PROP.button], [/^display(?:Left|Right)$/, FITTED.glazed],
    [/^(?:stick|matchStick[0-9]+|match\{match\})$/, PROP.timberZ],
    [/card/i, FITTED.plate],
  ],
  umbrella: [[/^handle$/, PROP.ringedGrip], [/^runner$/, ROUND.knurled], [/^ferrule$/, PROP.button]],
  wallClock: [[/^case$/, ROUND.ring], [/^arbor$/, PROP.button], [/^mark$/, FITTED.keyFront]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
