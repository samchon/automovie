import { AutoMovieArchetypeBag, AutoMovieArchetypeOverheadBin } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { goesHome } from "./goesHome";
import { goesWay } from "./goesWay";
import { graspOf } from "./graspOf";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { rollsOn } from "./rollsOn";
import { standsUntil } from "./standsUntil";
import { stepsTo } from "./stepsTo";
import { thingStays } from "./thingStays";
import { withJoints } from "./withJoints";
import { bodySeen } from "./bodySeen";
import { squareTo } from "../../../internal/whole-body/squareTo";

/**
 * A traveller with a cabin case: trailed on two wheels, rolled upright beside the body, its bar put
 * away, and lifted into a bin overhead.
 *
 * All places, degrees and seconds are chosen.
 */
export function luggageCases(): readonly IStagedCase[] {
  return [trailed(), spun(), stowed(), hoisted()];
}

/** The bar comes out, the case tips over onto its wheels and follows over three metres. */
function trailed(): IStagedCase {
  const walk = { step: 0.6, steps: 6, seconds: 0.55 } as const;
  const [drawn, tipped]: readonly [number, number] = [1.9, 2.6];
  return companyCase("luggage-trail", {
    seconds: tipped + goesAlong.lasts(walk) + 0.6, persons: [{ id: "a", moves: true }], things: () => [suitcase({ x: -0.3, y: 0, z: -0.25 }, 180)],
    does: () => [
      standsUntil("a", at("walks/begin")), takesBar(180), jointKept("suitcase", "telescope", 0, { until: at("takes the bar/contact") }),
      AutoMovieMotionPosture.play({
        id: "bar comes out", location: here(), from: at("takes the bar/contact"), body: "suitcase", pace: { type: "eased" },
        keys: [{ when: 0, values: [{ of: "telescope", value: 0 }] }, { when: 0.7, values: [{ of: "telescope", value: DRAWN }] }],
      }),
      jointKept("suitcase", "telescope", DRAWN, { from: at("bar comes out/end") }),
      goesWay("suitcase", { type: "world" }, [
        tilted(0, AXLE, 0, 0), tilted(drawn, AXLE, 0, 0), tilted(2.25, AXLE, 20), tilted(tipped, AXLE, 40, 0),
        // The arm stretches behind the walker first.
        tilted(3.3, AXLE + 0.03, 40), tilted(4, AXLE + 0.18, 40), tilted(5.5, AXLE + 1.81, 40), tilted(6.3, AXLE + 2.41, 40, 0),
      ]),
      ...rollsOn("suitcase", ["leftWheel", "rightWheel"]),
      goesAlong({ id: "walks", from: at(STAGE_START.id, tipped), ...walk }),
      bodySeen.moved(onPart("suitcase"), "walks/begin", "walks/end", { least: 2 }, AXES.ahead),
    ],
  });
}

/** Upright on four wheels beside the body, with a lift of the wrist as over a sill. */
function spun(): IStagedCase {
  const walk = { step: 0.6, steps: 6, seconds: 0.55 } as const;
  const [goes, side]: readonly [number, number] = [1.1, -0.42];
  const mark = (seconds: number, z: number, more: { readonly y?: number; readonly speed?: number } = {}): goesWay.IMark => {
    const { y = 0, speed } = more;
    return { at: seconds, place: { x: side, y, z }, ...(speed === undefined ? {} : { speed }) };
  };
  return companyCase("luggage-spinner", {
    seconds: goes + goesAlong.lasts(walk) + 0.5, persons: [{ id: "a", moves: true }], things: () => [withJoints(suitcase({ x: side, y: 0, z: 0.1 }, 0), [{ of: "telescope", value: DRAWN }])],
    does: () => [
      standsUntil("a", at("walks/begin")), takesBar(0, 0.8), jointKept("suitcase", "telescope", DRAWN),
      goesWay("suitcase", { type: "world" }, [
        mark(0, 0.1, { speed: 0 }), mark(goes, 0.1, { speed: 0 }), mark(1.9, 0.35), mark(2.3, 0.786), mark(2.425, 0.923, { y: 0.03 }), mark(2.55, 1.06), mark(4.1, 2.75), mark(4.7, 3.1, { speed: 0 }),
      ]),
      goesAlong({ id: "walks", from: at(STAGE_START.id, goes), ...walk }),
    ],
  });
}

/** The palm pushes the bar down until it is in. */
function stowed(): IStagedCase {
  return companyCase("luggage-stow-bar", {
    seconds: 2.7, things: () => [withJoints(suitcase({ x: -0.3, y: 0, z: 0.35 }, 180), [{ of: "telescope", value: DRAWN }])],
    does: () => [
      thingStays("suitcase"), jointKept("suitcase", "telescope", DRAWN, { until: at("pushes/contact") }),
      propAct.drives({ id: "pushes", from: BEGIN, joint: ["suitcase", "telescope"], arrives: 0.8, values: [[0, 0.5]], lasts: 0.2, join: barGrip.join("right", { on: onPart("suitcase", "pullGrip"), radius: BAR, turn: 180 }) }),
      jointKept("suitcase", "telescope", 0, { from: at("pushes/end") }), propAct.home(at("pushes/end"), "right", 0.6),
    ],
  });
}

/** From the floor before the feet to the chest, up to the opening of a bin with a step toward it, and in. */
function hoisted(): IStagedCase {
  const take = (side: "left" | "right") => barGrip.join(side, { on: onPart("suitcase", side === "left" ? "supportGrip" : "grip"), radius: BAR, turn: side === "left" ? 180 : 0 });
  const shelf: number = BIN.mountHeight + BIN.wall + CASE.depth / 2;
  return companyCase("luggage-hoist", {
    seconds: 5.6, persons: [{ id: "a", moves: true }],
    things: () => [
      suitcase({ x: 0, y: 0, z: 0.42 }, 0),
      withJoints(placeModel({ declaration: partModel("bin", AutoMovieArchetypeOverheadBin.part({ ...BIN })), at: { x: 0, y: 0, z: BIN_AT }, facing: 180, fixed: true }), [{ of: "doorHinge", value: BIN.doorTravel }]),
    ],
    does: () => [
      standsUntil("a", at("steps in/begin")), jointKept("bin", "doorHinge", BIN.doorTravel), jointKept("suitcase", "telescope", 0),
      AutoMovieMotionGrappling.hold({
        id: "holds too", location: here(), from: BEGIN, holds: [{ grip: take("left"), closes: graspOf({ side: "left", on: "suitcase", radius: BAR }) }], arrives: at("lifts/contact"), loads: at("lifts/lifts"), lasts: at("sets in/leaves"), stance: UNSTATED, returns: [goesHome({ side: "left", arrives: 0.8 })],
      }),
      AutoMovieMotionHandling.pickUp({
        id: "lifts", location: here(), from: BEGIN, support: { a: worldAt({ x: 0, y: 0, z: 0.42 }), b: facing(onPart("suitcase")), clear: 0.04 },
        grip: take("right"), closes: graspOf({ side: "right", on: "suitcase", radius: BAR }),
        arrives: 0.9, loads: 0.2, holds: at("sets in/leaves"), carry: comesTo(onPart("suitcase"), lying({ x: 0.275, y: 1.2, z: 0.45 }), 1), stays: 0,
        // The hips go down for it.
        stance: { ...UNSTATED, root: { frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: limbs.legs({ y: -0.269 }), spread: { distance: 0.06, angle: 40 } } },
      }),
      stepsTo({ id: "steps in", from: at("lifts/end"), seconds: 0.6, steps: [{ side: "right", to: worldAt({ x: -0.1, y: 0, z: 0.25 }) }] }),
      propAct.passes("comes to the opening", at("lifts/end"), [comesTo(onPart("suitcase"), lying({ x: 0.275, y: shelf + 0.03, z: 0.5 }), 0.9)]),
      AutoMovieMotionHandling.putDown({
        id: "sets in", location: here(), from: at("comes to the opening/arrival0"), grip: null, arrives: 0.8, releases: 0.3, opens: null, returns: goesHome({ arrives: 0.8 }), stays: null, stance: UNSTATED,
        place: { a: shifted(onPart("bin"), { x: -0.275, y: shelf, z: (BIN.depth - CASE.width) / 2 }, squareTo(AXES.up, AXES.left)), b: facing(onPart("suitcase")), clear: 0 },
      }),
      bodySeen.moved(onPart("suitcase", "grip"), STAGE_START.id, "sets in/end", { least: 1.2 }, AXES.up),
    ],
  });
}

/** The right hand closes on the bar of the case and keeps it to the end. */
function takesBar(turn: number, arrives: number = 0.9): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.hold({ ...barGrip.join("right", { on: onPart("suitcase", "pullGrip"), radius: BAR, turn }), id: "takes the bar", location: here(), from: BEGIN, arrives, lasts: null, stance: UNSTATED });
}

/** The case with its bar in. */
function suitcase(place: IAutoMovieVector3, turned: number): IPlacedModel {
  return placeModel({
    at: place, facing: turned,
    declaration: partModel("suitcase", AutoMovieArchetypeBag.part({
      kind: "suitcase", model: "lufthansa", pull: "pull100", kg: 8.5, handleDiameter: 2 * BAR, hoist: true, wheels: { diameter: 2 * WHEEL.radius, width: 0.02 },
    })),
  });
}

/** The case behind the walker, with its back to them and its axle at a place, tipped toward them by some degrees. */
function tilted(seconds: number, axle: number, degrees: number, speed?: number): goesWay.IMark {
  const angle: number = (degrees * Math.PI) / 180;
  return {
    at: seconds, ...(speed === undefined ? {} : { speed }),
    place: { x: -0.3, y: WHEEL.radius * (1 - AutoMovieGeometryMath.cos(angle)) + WHEEL.back * AutoMovieGeometryMath.sin(angle), z: axle - WHEEL.radius * AutoMovieGeometryMath.sin(angle) - WHEEL.back * AutoMovieGeometryMath.cos(angle) },
    // Turned about and then tipped: one half turn about an axis between the two.
    turned: { x: 0, y: AutoMovieGeometryMath.cos(angle / 2), z: AutoMovieGeometryMath.sin(angle / 2), w: 0 },
  };
}

/** A place of the case on its wide back, with its top to the right of the person. */
function lying(place: IAutoMovieVector3): IAutoMovieFrameReference {
  return shifted({ type: "world" }, place, squareTo(AXES.up, AXES.right));
}

const CASE = { height: 0.55, width: 0.4, depth: 0.23 } as const;
/** Metres that the bar comes out of the case, whose bar is 2 cm above the top when it is in. */
const DRAWN: number = 1 - CASE.height - 0.02;
/** Radius of the bar and of both handles. */
const BAR: number = 0.0125;
/** How far the axle stands behind the middle of the case. */
const WHEEL = { radius: 0.025, back: CASE.depth / 2 + 0.03 } as const;
/** Where the axle of the trailed case is at the begin. */
const AXLE: number = -0.25 + WHEEL.back;
const BIN = AutoMovieArchetypeOverheadBin.REFERENCE;
const BIN_AT: number = 0.85;
