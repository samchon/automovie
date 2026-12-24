import { AutoMovieArchetypeCraftTool, AutoMovieArchetypeVacuumCleaner } from "@automovie/archetypes";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanPace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStandingTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import { AutoMovieMotionHumanTasks as Tasks } from "../../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { AutoMovieMotionHumanUtensilTasks as Utensils } from "../../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { fixedSites } from "../internal/fixedSites";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import { AHEAD, facing, goesTo, gripsOn, owns, region, siteAt, still, touches, UP, X } from "./workCase";

const { at, inHand, world } = socialActCase;

const LOCATION = here();

/**
 * Work with a tool whose end follows a stated line, a floor vacuumed, a brick laid, a plank carried by
 * two, and hands placed from a kneel and from the back. Every place of the work lies
 * at a share of the worker's own lengths.
 */
export function taskFeatures(): readonly IMotionFeatureCase[] {
  return [
    painting(), hoeing(), vacuuming(), bandaging(), sewing(), knitting(),
    bricklaying(), carrying(), underCar(), placingPalms(),
  ];
}

/** The bristles go down the wall along the stated line and stay on it. */
function painting(): IMotionFeatureCase {
  return lined({
    name: "task-paint-stroke", events: ["start", "end"], order: ["stroke"], seconds: 0.9,
    tool: () => craftTool("tool", "paintbrush", "right"),
    // The wall stands an arm and a brush ahead; its +Z goes up.
    place: (body) => ({ x: -body.shoulderHalfWidth / 2, y: body.chestHeight, z: 1.3 * body.forearm + LENGTH.paintbrush }),
    basis: { y: minus(AHEAD), z: UP },
    points: [{ x: 0.05, y: 0, z: 0.05 }, { x: -0.02, y: 0, z: -0.15 }],
    pointing: () => ({ x: 0, y: -0.4, z: 1 }),
    play: (surface, [from, to]) => Tasks.paintStroke({
      brush: "tool", tip: "tip", surface, path: { type: "polyline", points: [from!, to!] }, seconds: 0.9,
    }),
  });
}

/** The blade comes down into the bed, goes through it toward the worker and comes up clear of it. */
function hoeing(): IMotionFeatureCase {
  /** From the bent arm to the soil where the blade bites. */
  const shaft: Placed = (body) => ({
    x: 0, y: body.upperArm - body.shoulderHeight, z: 1.4 * (body.upperArm + body.forearm) - body.forearm,
  });
  return lined({
    name: "task-hoe-bed", events: ["start", "bite", "pullEnd", "lifted"], order: ["bite", "pullEnd", "lifted"], seconds: 1.4,
    tool: (body) => rod(AutoMovieGeometryVector3.length(shaft(body)) + GRIP, 0.016, 1.2),
    place: (body) => ({ x: -body.shoulderHalfWidth, y: 0, z: 1.4 * (body.upperArm + body.forearm) }),
    basis: { y: UP, z: AHEAD },
    points: [{ x: 0, y: 0.15, z: 0.1 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -0.2 }, { x: 0, y: 0.1, z: -0.22 }],
    pointing: shaft,
    play: (bed, [raised, bite, pullEnd, lifted]) => Tasks.hoeBed({
      hoe: "tool", blade: "tip", bed, raised: raised!, bite: bite!, pullEnd: pullEnd!, lifted: lifted!,
      lowerSeconds: 0.4, pullSeconds: 0.6, liftSeconds: 0.4,
    }),
  });
}

/** One hand sends the head of the cleaner out along the floor and draws it back to where it was. */
function vacuuming(): IMotionFeatureCase {
  const stroke = 0.35;
  const head = siteAt("tool", "floorHead");
  const pace = { out: 0.9, back: 0.7 } as const;
  return staged("task-vacuum-stroke", (body) => {
    const [near, far] = [at(0, 0, 0), at(0, 0, stroke)];
    const floor = world(-body.shoulderHalfWidth, 0, 1.3 * (body.upperArm + body.forearm));
    return {
      props: [
        inHand("tool", AutoMovieArchetypeVacuumCleaner.create({
          location: LOCATION, id: "tool", ...AutoMovieArchetypeVacuumCleaner.REFERENCE,
        }, 1), "right", "handle", { neckHinge: 40 }),
      ],
      // The stroke enters with the head on the floor, where this first one leaves it.
      before: [Utensils.cleanFloorAlongPath({
        mode: "vacuum", tool: "tool", hand: "right", grip: "handle", near, far, passes: [{ at: floor }], pace: { approach: 0.8, ...pace },
      })],
      play: Utensils.vacuum({
        tool: "tool", side: "right", grip: "handle", frame: floor, ready: near, far, recovered: near,
        strokeSeconds: pace.out, recoverSeconds: pace.back,
      }),
    };
  }, [
    actingOrder("stroke", "forward", "recovered"),
    goesTo("tool", "floorHead", "stroke", "forward", AHEAD, stroke - SITE),
    still("tool", "floorHead", "stroke", "recovered"),
    { type: "past", point: head, of: { type: "world", point: { x: 0, y: 0, z: 0 } }, along: UP, during: actingDuring("stroke", "end"), minimum: -SITE, maximum: SITE },
    gripsOn("right", "tool", "handle", "start", "end"),
    touches("left", "tool", false, actingDuring("start", "end")),
    { type: "end", base: "standing" },
  ]);
}

/** The mouth of the roll goes over the top of the limb, never into it, and comes down on its other side. */
function bandaging(): IMotionFeatureCase {
  /** Metres from the middle of the limb to the roll, and the half of the angle between two points of its way. */
  const radius = 0.05;
  const half: number = Math.PI / 9;
  const points = [-4, -2, 0, 2, 4].map((step): IAutoMovieVector3 => ({
    x: radius * Math.sin(step * half), y: radius * Math.cos(step * half), z: 0,
  }));
  const middle = siteAt("origin", "at");
  // A straight way between two points of a circle is nearest its middle halfway.
  const least: number = radius * Math.cos(half) - SITE;
  return lined({
    name: "task-wrap-bandage", events: ["start", "wrapped"], order: ["wrap", "wrapped"], seconds: 1.2, curved: true,
    tool: () => rod(0.1, 0.018, 0.03),
    place: (body) => ({ x: -0.05, y: body.shoulderHeight - body.upperArm, z: 1.2 * body.forearm }),
    basis: { y: UP, z: AHEAD },
    points,
    pointing: () => AHEAD,
    play: (limb) => Tasks.wrapBandage({ roll: "tool", site: "tip", limb, path: { type: "polyline", points }, seconds: 1.2 }),
    seen: [
      { type: "apart", a: TIP, b: middle, during: actingDuring("start", "wrapped"), minimum: least, maximum: radius + SITE },
      {
        type: "past", point: TIP, of: middle, along: UP, minimum: least,
        during: { type: "at", instants: [{ type: "share", from: actingEvent("start"), to: actingEvent("wrapped"), share: 0.5 }] },
      },
    ],
  });
}

/** The point goes through the cloth, under it, out of it again and draws the thread up. */
function sewing(): IMotionFeatureCase {
  return lined({
    name: "task-sew-stitch", events: ["start", "pierced", "underFabric", "emerged", "drawn"],
    order: ["pierced", "underFabric", "emerged", "drawn"], seconds: 1.3,
    tool: () => craftTool("tool", "needle", "right"),
    place: (body) => ({ x: -0.05, y: body.shoulderHeight - body.upperArm, z: body.forearm }),
    seen: [...pinched(["thumb", "index"], "start", "end"), bentAs("middle", "pierced", 8)],
    basis: { y: UP, z: AHEAD },
    points: [
      { x: 0, y: 0.02, z: 0 }, { x: 0, y: -0.003, z: 0.005 }, { x: 0, y: -0.006, z: 0.012 }, { x: 0, y: 0, z: 0.02 },
      { x: 0, y: 0.06, z: 0.05 },
    ],
    pointing: () => ({ x: 0, y: -0.3, z: 1 }),
    play: (fabric, [ready, pierced, underFabric, emerged, drawn]) => Tasks.sewStitch({
      needle: "tool", tip: "tip", fabric, ready: ready!, pierced: pierced!, underFabric: underFabric!, emerged: emerged!, drawn: drawn!,
      insertSeconds: 0.3, passSeconds: 0.3, emergeSeconds: 0.3, drawSeconds: 0.4, side: "right",
      digits: [{ time: "pierced", digits: [{ type: "pose", digit: "middle", flexion: [8, 4, 2] }], event: "pinchAdjusted" }],
    }),
  });
}

/** The working needle visits every mark of a stitch about the tip of a needle that the other hand keeps still. */
function knitting(): IMotionFeatureCase {
  const events = ["start", "inserted", "wrapped", "drawn", "slipped"] as const;
  const offsets: readonly IAutoMovieVector3[] = [
    { x: 0.02, y: 0.03, z: -0.04 }, { x: 0, y: 0.005, z: -0.02 }, { x: 0.008, y: 0.01, z: -0.018 },
    { x: 0, y: 0.02, z: -0.03 }, { x: 0, y: 0.04, z: 0.01 },
  ];
  // The resting needle points ahead and to the right, the working one ahead and to the left.
  const turn = AutoMovieGeometryQuaternion.prepareAxisAngle(UP)(-45);
  const crossing: Placed = (body) => ({ x: 0, y: body.shoulderHeight - body.upperArm, z: body.forearm + body.hand });
  return staged("task-knit-stitch", (body) => {
    const [ready, inserted, wrapped, drawn, slipped] = offsets.map(({ x, y, z }) => ({ x, y, z: LENGTH.knittingNeedle + z }));
    const tip = crossing(body);
    const shown = offsets.map((offset) => AutoMovieGeometryVector3.add(tip, AutoMovieGeometryQuaternion.rotateVector(turn, offset)));
    const opened = shown[0]!;
    return {
      props: [
        craftTool("resting", "knittingNeedle", "left"), craftTool("tool", "knittingNeedle", "right"),
        fixedSites.mark("crossing", tip), ...shown.map((place, i) => fixedSites.mark(`${events[i]!}Mark`, place)),
      ],
      before: [AutoMovieMotionHumanHandling.bring({
        width: 0, approach: 0.6, hold: 0.3,
        hands: {
          left: { prop: "resting", site: "tip", target: facing(tip.x, tip.y, tip.z, UP, unit({ x: -1, y: 0, z: 1 })), align: "frame" },
          right: { prop: "tool", site: "tip", target: facing(opened.x, opened.y, opened.z, UP, unit({ x: 1, y: 0, z: 1 })), align: "frame" },
        },
      })],
      play: Tasks.knitStitch({
        needle: "tool", tip: "tip", restingNeedle: { type: "held", prop: "resting" },
        ready: ready!, inserted: inserted!, wrapped: wrapped!, drawn: drawn!, slipped: slipped!,
        insertSeconds: 0.3, wrapSeconds: 0.3, drawSeconds: 0.3, slipSeconds: 0.3, side: "right",
        digits: [{ time: "wrapped", digits: [{ type: "pose", digit: "index", flexion: [10, 5, 2] }], event: "yarnGuided" }],
      }),
    };
  }, [
    actingOrder("inserted", "wrapped", "drawn", "slipped"),
    ...events.map((event): IMotionFeaturePromise => ({ type: "meet", a: TIP, b: siteAt(`${event}Mark`, "at"), during: actingAt(event) })),
    {
      type: "meet", a: siteAt("resting", "tip"), b: siteAt("crossing", "at"), during: actingDuring("start", "end"),
      within: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
    },
    gripsOn("left", "resting", "grip", "start", "end"), gripsOn("right", "tool", "grip", "start", "end"),
    // The thumb keeps the needle while the index is held to the yarn.
    ...pinched(["thumb"], "start", "end"), bentAs("index", "wrapped", 10),
  ]);
}

/** These pads of the right hand lie by the place where it holds the tool. */
function pinched(digits: readonly ("thumb" | "index")[], from: string, to: string): readonly IMotionFeaturePromise[] {
  return digits.map((digit) => ({
    type: "apart", a: region(`${digit}PadRight`), b: siteAt("tool", "grip"), during: actingDuring(from, to), maximum: 0.02,
  }));
}

/** The first joint of a digit has the bend that the play states at its event. */
function bentAs(digit: "index" | "middle", event: string, degrees: number): IMotionFeaturePromise {
  const slack: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  return {
    type: "bend", bone: digit === "index" ? "rightIndexProximal" : "rightMiddleProximal", axis: "flexion", during: actingAt(event),
    minimum: degrees - slack, maximum: degrees + slack,
  };
}

/** The brick comes down flat on its bed, stays there once the hand has let it go, and the hand goes. */
function bricklaying(): IMotionFeatureCase {
  const bed = siteAt("tool", "bed");
  return staged("task-set-brick", (body) => {
    const course: IAutoMovieVector3 = { x: -body.shoulderHalfWidth, y: body.hipHeight, z: body.upperArm + body.forearm / 2 };
    return {
      props: [brick(), fixedSites.mark("course", course)],
      play: Tasks.setBrick({
        brick: "tool", side: "right", beddingSite: "bed", setback: 0.05, retreat: 0.08,
        // The bed of the brick looks down, as the frame it comes to lie in does.
        course: facing(course.x, course.y, course.z, minus(UP), AHEAD),
        approachSeconds: 0.8, bedSeconds: 0.3, withdrawSeconds: 0.5,
      }),
    };
  }, [
    actingOrder("bedded", "released"),
    { type: "meet", a: bed, b: siteAt("course", "at"), during: actingDuring("bedded", "end") },
    { type: "faces", point: bed, toward: minus(UP), during: actingDuring("bedded", "end"), maximum: 1 },
    // It comes down on the bed, not along it.
    {
      type: "travel", point: bed, along: UP, to: actingEvent("bedded"), maximum: -0.01,
      from: { type: "share", from: actingEvent("start"), to: actingEvent("bedded"), share: 0.8 },
    },
    still("tool", "bed", "bedded", "end"),
    touches("right", "tool", true, actingAt("start", "bedded")),
    touches("right", "tool", false, actingAt("end")),
    { type: "apart", a: { type: "socket", socket: "gripRight" }, b: siteAt("tool", "grip"), during: actingAt("end"), minimum: 0.05 },
    { type: "end", base: "standing" },
  ]);
}

/** Two people keep a plank level between them by its ends and walk it to its place. */
function carrying(): IMotionFeatureCase {
  const distance = 0.6;
  /** Metres from the middle of the plank to each hand. */
  const grip = 0.45;
  const holders = [["a", "left", "right", -1], ["b", "right", "left", 1]] as const;
  const during = actingDuring("start", "end");
  return {
    name: "task-carry-plank",
    location: LOCATION,
    // Each stands half a pair of shoulders beyond the end the inner hand holds.
    performers: holders.map(([subject, , , way]) => ({
      subject, body: "m-average", spaced: { x: { metres: way * grip, shares: { shoulderHalfWidth: way } } },
    })),
    fitted(body) {
      const departure = at(0, body.hipHeight, 1.2 * body.forearm);
      const reach: number = grip + body.shoulderHalfWidth;
      return {
        props: [plank(grip, departure)],
        composition: holders.map(([subject, , , way]) => AutoMovieMotionHumanChain.subject(subject, LOCATION).play({
          id: "act",
          ...Tasks.carryWorkLoad({
            load: "plank", frame: world(0, 0, 0), departure,
            arrival: { ...departure, position: { ...departure.position, z: departure.position.z + distance } },
            holders: holders.map(([holder, side, site]) => ({ subject: holder, side, site, start: "start" as const })),
            settleSeconds: 0.4, route: { target: world(way * reach, 0, distance), pace: AutoMovieMotionHumanPace.SLOW },
          }),
        })),
      };
    },
    promises: [
      actingOrder("carried"),
      ...holders.flatMap(([subject, side, site]): readonly IMotionFeaturePromise[] => [
        { type: "contact", subject, part: `${side}Hand`, with: "plank", open: true, during },
        { type: "meet", a: { type: "socket", subject, socket: side === "left" ? "gripLeft" : "gripRight" }, b: siteAt("plank", site), during },
        {
          type: "travel", point: { type: "root", subject }, from: actingEvent("start"), to: actingEvent("carried"), along: AHEAD,
          minimum: distance - 0.02, maximum: distance + 0.02,
        },
        { type: "end", subject, base: "standing" },
      ]),
      {
        type: "travel", point: siteAt("plank", "left"), from: actingEvent("start"), to: actingEvent("carried"), along: AHEAD,
        minimum: distance - SITE, maximum: distance + SITE,
      },
      { type: "past", point: siteAt("plank", "left"), of: siteAt("plank", "right"), along: UP, during, minimum: -SITE, maximum: SITE },
      still("plank", "left", "carried", "end"),
    ],
  };
}

/** Somebody on their back has the palm up against a place over the shoulder, and then the arm is down again. */
function underCar(): IMotionFeatureCase {
  const palm = region("palmRight");
  const on = actingDuring("contact", "withdraw");
  return staged("task-work-under-car", (body) => ({
    props: [],
    before: [AutoMovieMotionHumanFloor.lieDown({
      from: "standing", kind: "supine", side: "right", lead: "right", kneel: 1.2, stage: 1.2, hold: 0.5,
    })],
    play: Tasks.workUnderCar({
      side: "right",
      // The underside of the car looks down.
      target: overSternum({ x: -body.shoulderHalfWidth, y: 1.5 * body.forearm, z: 0 }, X),
      approachSeconds: 0.8, holdSeconds: 0.6, withdrawSeconds: 0.8,
    }),
  }), [
    actingOrder("contact", "withdraw"),
    { type: "past", point: palm, of: region("sternum"), along: UP, during: on, minimum: 1.45, maximum: 1.55, per: { measures: ["forearm"] } },
    { type: "faces", point: palm, toward: UP, during: on, maximum: ATTITUDE },
    { type: "travel", point: palm, from: actingEvent("contact"), to: actingEvent("withdraw"), maximum: SITE },
    { type: "travel", point: palm, from: actingEvent("start"), to: actingEvent("end"), maximum: SITE },
    { type: "end", base: "lying" },
  ]);
}

/** From the knees both palms go down one on the other, and stay. */
function placingPalms(): IMotionFeatureCase {
  const held = actingDuring("handsPlaced", "end");
  /** Metres of the upper palm over the lower one, and between the two across. */
  const thickness = 0.03;
  const beside = 0.02;
  return staged("task-cpr-reach", (body) => {
    const palm = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget => overSternum({
      x: (side === "left" ? 0.5 : -0.5) * beside,
      y: (side === "left" ? 0 : thickness) - 1.1 * body.upperArm,
      z: 1.3 * body.upperArm,
    }, AHEAD);
    return {
      props: [],
      before: [AutoMovieMotionHumanStandingTransitions.kneelSit({
        knee: "right", step: 0.5, lower: 0.5, settle: 0.5, hold: 0.5, posture: {}, hands: "free",
      })],
      play: Tasks.cprReach({ leftPalm: palm("left"), rightPalm: palm("right"), reachSeconds: 0.7, holdSeconds: 0.5 }),
    };
  }, [
    actingOrder("handsPlaced"),
    ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
      { type: "faces", point: region(sided("palm", side)), toward: minus(UP), during: held, maximum: ATTITUDE },
      { type: "travel", point: region(sided("palm", side)), from: actingEvent("handsPlaced"), to: actingEvent("end"), maximum: SITE },
    ]),
    {
      type: "past", point: region("palmRight"), of: region("palmLeft"), along: UP, during: held,
      minimum: thickness - SITE, maximum: thickness + SITE,
    },
    { type: "apart", on: "floor", a: region("palmRight"), b: region("palmLeft"), during: held, maximum: beside + SITE },
    { type: "end", base: "kneeling" },
  ]);
}

type Placed = (body: IAutoMovieBodyMeasure) => IAutoMovieVector3;

interface ILined {
  name: string;

  /** An event for each point, or for the first and the last of a curved line. */
  events: readonly string[];

  /** The events that come in this order. */
  order: readonly string[];
  seconds: number;
  tool(body: IAutoMovieBodyMeasure): IAutoMovieMotionPerformance.IProp;

  /** The origin of the frame the points are stated in, and where its +Y and +Z look. */
  place: Placed;
  basis: { y: IAutoMovieVector3; z: IAutoMovieVector3 };
  points: readonly IAutoMovieVector3[];

  /** Whether the points between the first and the last only shape the line. */
  curved?: true;

  /** Where the tool points when it is brought to its first point. */
  pointing: Placed;
  play(frame: IAutoMovieMotionFrameTarget, points: readonly IAutoMovieVector3[]): IAutoMovieMotionHumanPlay;

  /** What else is seen. The origin of the frame is the site `at` of `origin`. */
  seen?: readonly IMotionFeaturePromise[];
}

/**
 * A held tool is brought to the first point of its line and then plays it: its end is
 * at each point at its event, and stays on the straight way between them.
 */
function lined(props: ILined): IMotionFeatureCase {
  const { events, points, basis, curved, seen = [] } = props;
  const across = AutoMovieGeometryVector3.cross(basis.y, basis.z);
  const shown = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryVector3.add(
    AutoMovieGeometryVector3.scale(across, x),
    AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(basis.y, y), AutoMovieGeometryVector3.scale(basis.z, z)),
  );
  const marked: readonly IAutoMovieVector3[] = curved ? [points[0]!, points.at(-1)!] : points;
  const mark = (index: number) => siteAt(`${events[index]!}Mark`, "at");
  return staged(props.name, (body) => {
    const origin = props.place(body);
    const placed = marked.map((point) => AutoMovieGeometryVector3.add(origin, shown(point)));
    const first = placed[0]!;
    const pointing = unit(props.pointing(body));
    // The side of the tool that looks up as far as its line allows.
    const out = unit(AutoMovieGeometryVector3.subtract(
      UP, AutoMovieGeometryVector3.scale(pointing, AutoMovieGeometryVector3.dot(UP, pointing)),
    ));
    return {
      props: [
        props.tool(body), fixedSites.mark("origin", origin),
        ...placed.map((point, i) => fixedSites.mark(`${events[i]!}Mark`, point)),
      ],
      before: [AutoMovieMotionHumanHandling.bring({
        width: 0, approach: 0.7, hold: 0.3,
        hands: { right: { prop: "tool", site: "tip", target: facing(first.x, first.y, first.z, out, pointing), align: "frame" } },
      })],
      play: props.play(facing(origin.x, origin.y, origin.z, basis.y, basis.z), points),
    };
  }, [
    actingOrder(...props.order),
    { type: "last", from: actingEvent("start"), to: actingEvent("end"), minimum: props.seconds - 1 / 24, maximum: props.seconds + 1 / 24 },
    ...events.map((event, i): IMotionFeaturePromise => ({ type: "meet", a: TIP, b: mark(i), during: actingAt(event) })),
    ...(curved ? [] : points.slice(1).flatMap((point, i): readonly IMotionFeaturePromise[] =>
      squareTo(shown(AutoMovieGeometryVector3.subtract(point, points[i]!))).map((along) => ({
        type: "past", point: TIP, of: mark(i), along, minimum: -SITE, maximum: SITE, during: actingDuring(events[i]!, events[i + 1]!),
      })))),
    ...seen,
    gripsOn("right", "tool", "grip", "start", "end"), owns("tool", actingDuring("start", "end")),
    { type: "end", base: "standing" },
  ]);
}

/** One worker with props placed by their own lengths. */
function staged(
  name: string,
  stage: (body: IAutoMovieBodyMeasure) => {
    props: IAutoMovieMotionPerformance.IProp[];
    before?: readonly IAutoMovieMotionHumanPlay[];
    play: IAutoMovieMotionHumanPlay;
  },
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name, location: LOCATION, promises,
    performers: [{ subject: "a", body: "m-average" }],
    fitted(body) {
      const { props, before = [], play } = stage(body);
      let track: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a", LOCATION);
      for (const [i, previous] of before.entries()) track = track.play({ id: `before${i + 1}`, ...previous });
      return { props, composition: track.play({ id: "act", ...play }) };
    },
  };
}

/** A place about the performer's own sternum, stated along the axes of the world, that looks down once it is turned half round this axis. */
function overSternum(position: IAutoMovieVector3, axis: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "offset", of: { type: "site", site: "sternum" }, axes: "world",
    transform: { position, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(180) },
  };
}

function craftTool(id: string, kind: keyof typeof LENGTH | "needle", side: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  return inHand(id, AutoMovieArchetypeCraftTool.create({ location: LOCATION, id, kind }), side, "grip");
}

/** A round shaft along +Z in the right hand, held {@link GRIP} metres before its butt, with its working end `tip`. */
function rod(length: number, radius: number, mass: number): IAutoMovieMotionPerformance.IProp {
  return rigidCaptureProp(
    { id: "tool", location: LOCATION, frame: at(0, 0, 0), points: {}, held: { subject: "a", side: "right", site: "grip" } },
    "shaft", { mass, centerOfMass: null, restitution: 0.2 },
    [{ id: "body", material: "wood", kind: "capsule", radius, halfLength: length / 2 - radius, transform: at(0, 0, length / 2, 90, X) }],
    [
      toolCaseContact("grip", "handle", { x: 0, y: 0, z: GRIP }, minus(UP), AHEAD, {
        grip: "power", symmetry: "round", aperture: 2 * radius, length: 2 * GRIP,
      }),
      toolCaseContact("tip", "socket", { x: 0, y: 0, z: length }, UP, X),
    ],
  );
}

/** A brick of 215 by 102.5 by 65 mm (BS EN 771-1, the format of BS 4729), taken across its width from above. */
function brick(): IAutoMovieMotionPerformance.IProp {
  const [length, width, height] = [0.215, 0.1025, 0.065];
  return rigidCaptureProp(
    { id: "tool", location: LOCATION, frame: at(0, 0, 0), points: {}, held: { subject: "a", side: "right", site: "grip" } },
    "brick", { mass: 2.2, centerOfMass: null, restitution: 0.2 },
    [{ id: "body", material: "stone", kind: "box", halfExtents: { x: width / 2, y: height / 2, z: length / 2 }, transform: at(0, 0, 0) }],
    [
      toolCaseContact("grip", "handle", { x: 0, y: height / 2, z: 0 }, UP, AHEAD, { grip: "power", aperture: width, length: 0.1 }),
      toolCaseContact("bed", "surface", { x: 0, y: -height / 2, z: 0 }, minus(UP), minus(X)),
    ],
  );
}

/** A round plank along X with a bar for one hand this far from its middle at each end. */
function plank(grip: number, frame: IAutoMovieRigidTransform): IAutoMovieMotionPerformance.IProp {
  const radius = 0.03;
  const bar = (id: string, x: number) => toolCaseContact(id, "bar", { x, y: 0, z: 0 }, UP, { x: -Math.sign(x), y: 0, z: 0 }, {
    aperture: 2 * radius, symmetry: "round",
  });
  return rigidCaptureProp(
    { id: "plank", location: LOCATION, frame, points: {} }, "plank", { mass: 6, centerOfMass: null, restitution: 0.2 },
    [{ id: "body", material: "wood", kind: "capsule", radius, halfLength: grip + 0.05 - radius, transform: at(0, 0, 0, 90, AHEAD) }],
    [bar("left", grip), bar("right", -grip)],
  );
}

/** Two directions square to a line and to each other. */
function squareTo(line: IAutoMovieVector3): readonly IAutoMovieVector3[] {
  const way = unit(line);
  const first = unit(AutoMovieGeometryVector3.cross(way, Math.abs(way.y) < 0.9 ? UP : X));
  return [first, AutoMovieGeometryVector3.cross(way, first)];
}

function unit(vector: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.scale(vector, 1 / AutoMovieGeometryVector3.length(vector));
}

function minus(vector: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.scale(vector, -1);
}

/** Metres from the butt to the tip of the craft tools whose length places the work. */
const LENGTH = { paintbrush: 0.3, knittingNeedle: 0.3 } as const;

/** Metres from the butt of a shaft to the middle of the hand on it. */
const GRIP: number = 0.05;

const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const ATTITUDE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE;

const TIP = siteAt("tool", "tip");
