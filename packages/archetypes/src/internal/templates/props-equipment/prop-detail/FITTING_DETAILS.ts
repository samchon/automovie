import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { edgedForm } from "../detail-forms/edgedForm";
import { framed } from "../detail-forms/framed";
import { grooves } from "../detail-forms/grooves";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { ringForm } from "../detail-forms/ringForm";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import { PROP_DRESSES } from "./PROP_DRESSES";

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
  sectionalDoor: [[/^panel$/, APPARATUS_DRESSES.panelRibs], [/^handle$/, FIXTURE_DRESSES.housing]],
  robotArm: [
    [/^plate$/, ROUND_DRESSES.rimmedDisc], [/^(?:shoulder|elbow)Housing$/, APPARATUS_DRESSES.flywheel],
    [/^(?:upperLink|foreLink|column)$/, APPARATUS_DRESSES.barSleeve],
    [/^leftJaw$/, APPARATUS_DRESSES.leftJaw], [/^rightJaw$/, APPARATUS_DRESSES.rightJaw],
  ],
  bellFrame: [
    [/^bell-lip$/, ROUND_DRESSES.ring], [/^bell-crown$/, ROUND_DRESSES.rimmedDisc],
    [/^(?:crossbeam|side-beam-|post-)/, JOINERY_DRESSES.board], [/^axle$/, APPARATUS_DRESSES.barSleeve],
  ],
  bin: [[/^lid$/, APPARATUS_DRESSES.treadY], [/^wheel-/, PROP_DRESSES.wheel], [/^handle$/, APPARATUS_DRESSES.grip]],
  // Cut away the underside. The full top and front lip take the foot and fingers.
  climbingHold: [[/^ledge$/, slabForm("x", [
    [-1, -1], [1, -1], [1, 1], [0.48, 1], [0.28, 0.96], [-0.32, 0.62], [-0.85, -0.24], [-1, -0.68],
  ], [[0, 1], [1, 1]])]],
  crosstie: [[/^crosstie$/, PROP_DRESSES.timberX]],
  crowdBarrier: [[/^foot-/, APPARATUS_DRESSES.twoGrips], [/^post-/, APPARATUS_DRESSES.cappedPost], [/^rail-/, APPARATUS_DRESSES.beadedBar]],
  drawbridge: [[/^plank$/, PROP_DRESSES.timberX], [/^pin$/, APPARATUS_DRESSES.barSleeve], [/^sill$/, JOINERY_DRESSES.board]],
  loadingTower: [[/^(?:platform|gangway|lower-floor)$/, APPARATUS_DRESSES.treadY], [/^(?:rear|front)-jamb-/, JOINERY_DRESSES.post]],
  ropeStanchions: [[/-base$/, FIXTURE_DRESSES.columnBase], [/-post$/, APPARATUS_DRESSES.cappedPost]],
  roundabout: [[/^platform$/, ROUND_DRESSES.rimmedDisc], [/^bar$/, APPARATUS_DRESSES.grip], [/^spindle$/, APPARATUS_DRESSES.barSleeve]],
  seesaw: [[/^beam$/, PROP_DRESSES.timberZ], [/^post$/, JOINERY_DRESSES.post], [/Bar$/, APPARATUS_DRESSES.twoGrips]],
  swing: [[/^seat$/, JOINERY_DRESSES.slatted], [/^beam$/, APPARATUS_DRESSES.beadedBar]],
  trafficCone: [[/^base$/, workedEdge("z", [[0, 0], [0.68, 0], [0.87, 0.04], [1, 0.16]])]],
  valve: [[/^bonnet$/, ROUND_DRESSES.ring], [/^spoke$/, APPARATUS_DRESSES.barSleeve]],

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
    [/^tongue$/, APPARATUS_DRESSES.tongue]],
  scubaSet: [
    [/^cylinder$/, turnedForm([[0.78, 0], [0.94, 0.012], [1, 0.04], [1, 0.9], [0.95, 0.94], [0.8, 0.97],
      [0.5, 0.99], [0.3, 0.99], [0.3, 1]])],
    [/^valve$/, ROUND_DRESSES.knurled], [/^second-stage$/, FIXTURE_DRESSES.dial],
  ],
  sledgehammer: [[/^handle$/, ROUND_DRESSES.contouredGrip], [/^head$/, PROP_DRESSES.timberZ]],
  stageBladeProp: [[/^grip$/, PROP_DRESSES.ringedGrip], [/^binding$/, ROUND_DRESSES.easedRing]],
  stageFittedCarrier: [[/^(?:front|rear)-wall$/, FIXTURE_DRESSES.bordered], [/^base$/, FIXTURE_DRESSES.housing]],
  stageFootwear: [[/^pull$/, APPARATUS_DRESSES.grip], [/^sole$/, FIXTURE_DRESSES.front]],
  stageJacket: [[/^zipPull$/, framed("z", 0.16)], [/^closurePath$/, APPARATUS_DRESSES.treadFront]],
  stageWeaponProp: [[/^shaft$/, APPARATUS_DRESSES.twoGrips]],
  swimFin: [[/^sole$/, APPARATUS_DRESSES.treadY], [/^roof$/, APPARATUS_DRESSES.cushionY], [/^counter$/, APPARATUS_DRESSES.cushionZ]],

  // Lens retaining rings, keys, frame mouldings and the flange at a lens mount.
  camera: [
    [/^lens$/, ringForm([[0.7, 0], [1, 0.02], [1, 0.18], [0.85, 0.2], [0.85, 0.3],
      [1, 0.32], [1, 0.79], [0.82, 0.81], [0.82, 0.9], [0.97, 0.9], [0.97, 1], [0, 1], [0, 0]])],
    [/^shutterKey$/, PROP_DRESSES.button], [/^body$/, FIXTURE_DRESSES.housing],
  ],
  phone: [[/^body$/, FIXTURE_DRESSES.front], [/^sideKey$/, FIXTURE_DRESSES.housing], [/^lensGlass$/, FIXTURE_DRESSES.disc]],
  radio: [[/Knob$/, ROUND_DRESSES.knurled], [/^talkKey$/, FIXTURE_DRESSES.housing]],
  remote: [[/^body$/, FIXTURE_DRESSES.plate], [/Cap$/, PROP_DRESSES.button]],
  tablet: [[/^body$/, FIXTURE_DRESSES.front], [/^topKey$/, FIXTURE_DRESSES.keyUp], [/^glass$/, FIXTURE_DRESSES.front]],

  cargoPod: [[/^hatch-grip$/, APPARATUS_DRESSES.tubeY], [/^hatch-post-/, APPARATUS_DRESSES.tubeZ]],
  plankCoffer: [[/^lid$/, framed("y", 0.03, false, [1, 9])], [/^post-/, JOINERY_DRESSES.post], [/^hinge-/, APPARATUS_DRESSES.barSleeve]],
  pourVessel: [[/^handle$/, ROUND_DRESSES.contouredGrip]],
  scenicBasket: [[/^(?:body|lid-wall|willow-panel-(?:\d+|\{panel\}))$/, ringForm([
    [1, 0], ...grooves(0.04, 0.91, 12, 0.87, 1), [1, 0.93], [0.93, 0.98], [0.7, 1],
    [0.25, 1], [0, 0.97], [0, 0],
  ])]],
  squeezeTube: [[/^cap$/, ROUND_DRESSES.knurled], [/^body$/, turnedForm([[0.72, 0], [0.94, 0.09], [1, 0.25], [1, 0.91], [0.62, 1]])]],
  zipperPouch: [[/^tab$/, framed("y", 0.16)], [/^(?:slider-stem|stop-)/, FIXTURE_DRESSES.housing]],

  book: [[/Cover$/, JOINERY_DRESSES.board], [/^(?:front|back)$/, APPARATUS_DRESSES.sheetY]],
  // Eight shallow flutes between the cardinal contact lines. The grip,
  // finger pad and touching tips retain the stated radius at every station.
  chopsticks: [[/^(?:upper|lower)$/, ribbedForm(8, [
    [0, 1], [0.16, 0.98], [0.36, 0.16], [0.5, 0], [0.64, 0.16], [0.84, 0.98],
  ], [[0, 0.87, 1], [0.17, 0.87, 1], [0.26, 0.94, 1], [1, 0.94, 1]])]],
  comb: [[/^spine$/, FIXTURE_DRESSES.housing], [/^tooth$/, edgedForm("y", "x", 0.24, [[0, 0.29], [0.12, 0.1], [0.88, 0], [1, 0]])]],
  hammock: [[/Post$/, APPARATUS_DRESSES.cappedPost], [/Bar$/, APPARATUS_DRESSES.beadedBar]],
  lighter: [[/^wheel$/, ROUND_DRESSES.knurled], [/^body$/, FIXTURE_DRESSES.housing], [/^valve$/, FIXTURE_DRESSES.keyUp]],
  potteryWheel: [[/^head$/, ROUND_DRESSES.rimmedDisc], [/^stand$/, FIXTURE_DRESSES.columnBase]],
  sculptingStand: [[/^(?:base|disc)$/, ROUND_DRESSES.rimmedDisc], [/^column$/, ROUND_DRESSES.telescope]],
  tabletopSocialProps: [
    [/^button(?:Left|Right)$/, PROP_DRESSES.button], [/^display(?:Left|Right)$/, FIXTURE_DRESSES.glazed],
    [/^(?:stick|matchStick[0-9]+|match\{match\})$/, PROP_DRESSES.timberZ],
    [/card/i, FIXTURE_DRESSES.plate],
  ],
  umbrella: [[/^handle$/, PROP_DRESSES.ringedGrip], [/^runner$/, ROUND_DRESSES.knurled], [/^ferrule$/, PROP_DRESSES.button]],
  wallClock: [[/^case$/, ROUND_DRESSES.ring], [/^arbor$/, PROP_DRESSES.button], [/^mark$/, FIXTURE_DRESSES.keyFront]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
