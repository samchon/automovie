import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { BAR_REFERENCE } from "../../internal/mounted-fixtures/BAR_REFERENCE";
import { BIN_MODELS } from "../../internal/street-fixtures/BIN_MODELS";
import { DIAL_BUILD } from "../../internal/mounted-fixtures/DIAL_BUILD";
import { MIRROR_INPUTS } from "./internal/MIRROR_INPUTS";
import { MOUNTED_FIXTURE_INPUTS } from "./internal/MOUNTED_FIXTURE_INPUTS";
import { OBSTACLE_INPUTS } from "./internal/OBSTACLE_INPUTS";
import { PLAYGROUND_INPUTS } from "./internal/PLAYGROUND_INPUTS";
import { SWING_INPUTS } from "./internal/SWING_INPUTS";
import { WALL_INPUTS } from "./internal/WALL_INPUTS";
import { AutoMovieArchetypeWall } from "../../templates/architecture/AutoMovieArchetypeWall";
import { AutoMovieArchetypeHandrailBar } from "../../templates/architecture/AutoMovieArchetypeHandrailBar";
import { AutoMovieArchetypeBellFrame } from "../../templates/architecture/AutoMovieArchetypeBellFrame";
import * as LegacyBin from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypeBin } from "../../templates/architecture/AutoMovieArchetypeBin";
import { AutoMovieArchetypeBoard } from "../../templates/architecture/AutoMovieArchetypeBoard";
import * as LegacyControl from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { AutoMovieArchetypeControl } from "../../templates/architecture/AutoMovieArchetypeControl";
import { AutoMovieArchetypeLoadingTower } from "../../templates/architecture/AutoMovieArchetypeLoadingTower";
import * as LegacyMirror from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeMirror } from "../../templates/architecture/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeRopeStanchions } from "../../templates/architecture/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeRoundabout } from "../../templates/architecture/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSandbag } from "../../templates/architecture/AutoMovieArchetypeSandbag";
import { AutoMovieArchetypeSeesaw } from "../../templates/architecture/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSwing } from "../../templates/architecture/AutoMovieArchetypeSwing";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import { asPartCase } from "./internal/asPartCase";

/** An inch, metres. */
const INCH: number = AutoMovieArchetypeUnits.INCH;

/** What rounding leaves of a stated size or a placed part, metres. */
const PLACED: number = 1e-6;

/** How far the default facets of a round leave it at most, metres. */
const FACET: number = 1e-3;

/** A 3 m seesaw. */
function seesaw() {
  return AutoMovieArchetypeSeesaw.part({ ...PLAYGROUND_INPUTS.seesaw });
}

/** The bell's own parts, and those of the frame it swings in. */
const BELL = ["bell-crown", "bell-shoulder", "bell-flare", "bell-lip"];
const BELL_POSTS = [
  "plinth", "crossbeam", "canopy",
  "post--1--1", "post--1-1", "post-1--1", "post-1-1",
];

/** The bell frame with some of its measures changed. */
function bellFrame(
  change: Partial<
    Record<AutoMovieArchetypeBellFrame.AuthoredDimension, number>
  > & { bell?: Partial<AutoMovieArchetypeBellFrame.IBellForm> } = {},
) {
  return AutoMovieArchetypeBellFrame.part({
    ...MOUNTED_FIXTURE_INPUTS.bellFrame,
    ...change,
  });
}

/** A low bar on two posts of its author's own sizes, with some of them changed. */
function ownBar(
  change: Partial<Omit<AutoMovieArchetypeHandrailBar.IPartParams, "kind" | "location">>,
) {
  return AutoMovieArchetypeHandrailBar.part({
    kind: "high",
    source: "specimen",
    height: 1.9,
    diameter: 0.034,
    length: 1.2,
    post: 0.08,
    mass: 30,
    ...change,
  });
}

/** A short grab bar of its author's own sizes, with some of them changed. */
function ownGrab(
  change: Partial<Omit<AutoMovieArchetypeHandrailBar.IPartParams, "kind" | "location">>,
) {
  return AutoMovieArchetypeHandrailBar.part({
    kind: "grab",
    source: "specimen",
    height: 1.1,
    diameter: 0.03,
    length: 0.45,
    gap: 0.06,
    mass: 0.8,
    ...change,
  });
}

/** A bar held by its wall that has no name here, with some of its sizes changed. */
function formedBar(
  change: Partial<Omit<AutoMovieArchetypeHandrailBar.IFormedParams, "form" | "location">>,
) {
  return AutoMovieArchetypeHandrailBar.part({
    form: { name: "wardrobe rod", held: "wall" },
    height: 1.7,
    diameter: 0.025,
    length: 0.9,
    gap: 0.25,
    mass: 1.1,
    ...change,
  });
}

/** A pinboard with a tray, which has no name here, with some of its sizes changed. */
function formedBoard(
  change: Partial<Omit<AutoMovieArchetypeBoard.IFormedParams, "form" | "location">>,
) {
  return AutoMovieArchetypeBoard.part({
    form: { name: "felt board", color: "#4b5d3a", tray: true },
    width: 1.4,
    height: 1,
    depth: 0.03,
    mount: 0.6,
    tray: 0.08,
    mass: 7,
    ...change,
  });
}

/** A whiteboard its author measured, with some of its measures changed. */
function specimenBoard(
  change: Partial<AutoMovieArchetypeBoard.IPartParams> = {},
) {
  return AutoMovieArchetypeBoard.part({
    kind: "whiteboard",
    source: "specimen",
    width: 1.1,
    height: 0.9,
    depth: 0.02,
    tray: 0.06,
    trayHeight: 0.035,
    mount: 0.7,
    mass: 9,
    ...change,
  });
}

/** A long lever of its author's own sizes, with some of them changed. */
function lever(
  change: Partial<Omit<LegacyControl.AutoMovieArchetypeControl.ILeverParams, "kind" | "location">>,
) {
  return LegacyControl.AutoMovieArchetypeControl.create({
    kind: "lever",
    source: "specimen",
    height: 1.4,
    length: 0.2,
    knob: 0.045,
    arm: 0.016,
    hub: 0.04,
    bore: 0.03,
    rise: 10,
    mass: 0.6,
    ...change,
  });
}

/** A dial of its author's own sizes that turns a quarter round. */
function dial(change: Partial<Omit<LegacyControl.AutoMovieArchetypeControl.IDialParams, "kind" | "location">>) {
  return LegacyControl.AutoMovieArchetypeControl.create({
    kind: "dial",
    source: "specimen",
    height: 1,
    head: 0.06,
    proud: 0.03,
    turn: 90,
    mass: 0.1,
    ...change,
  });
}

/** The standing mirror, tilting 20 degrees either way, with some measures changed. */
function standingMirror(
  change: Partial<Record<AutoMovieArchetypeMirror.Dimension, number>>,
) {
  return AutoMovieArchetypeMirror.part({ ...MIRROR_INPUTS.cheval, tilt: 20, ...change });
}

/** The loading tower with some of its measures changed. */
function tower(
  change: Partial<
    Record<AutoMovieArchetypeLoadingTower.Dimension, number>
  > = {},
) {
  return AutoMovieArchetypeLoadingTower.part({
    ...MOUNTED_FIXTURE_INPUTS.loadingTower,
    ...change,
  });
}

/** A swing whose seat hangs 2 m below its pivot. */
function swing() {
  return AutoMovieArchetypeSwing.part({ ...SWING_INPUTS });
}

/** A roundabout of 1.5 m radius whose platform stands 0.2 m high. */
function roundabout() {
  return AutoMovieArchetypeRoundabout.part({ ...PLAYGROUND_INPUTS.roundabout });
}

/** The directions a site's axis makes with the model's, in degrees. */
function facing(
  site: string,
  axis: "x" | "y" | "z",
  to: "x" | "y" | "z",
  degrees: number,
): IArchetypePromise {
  return {
    name: `${site}'s ${axis} axis is ${degrees} degrees from the model's ${to}`,
    read: { type: "angle", from: { site, axis }, to },
    equals: degrees,
    within: 1e-6,
  };
}

/** A slab's walking surface lies level on its top face and spans its plan. */
function onSlab(slab: string, site: string): IArchetypePromise[] {
  return [
    {
      name: `${site} lies level on the top face of ${slab}`,
      read: {
        type: "distance",
        from: { parts: [slab], align: { y: "max" } },
        to: { site },
        along: "y",
      },
      equals: 0,
      within: 1e-9,
    },
    ...(["x", "z"] as const).flatMap((axis): IArchetypePromise[] => [
      {
        name: `${site} is centred on ${slab} along ${axis}`,
        read: {
          type: "distance",
          from: { parts: [slab] },
          to: { site },
          along: axis,
        },
        equals: 0,
        within: 1e-9,
      },
    ]),
    {
      name: `${site} spans ${slab} across`,
      read: { type: "size", site, of: "width" },
      equals: { read: { type: "extent", parts: [slab], along: "x" } },
      within: 1e-9,
    },
    {
      name: `${site} spans ${slab} along`,
      read: { type: "size", site, of: "depth" },
      equals: { read: { type: "extent", parts: [slab], along: "z" } },
      within: 1e-9,
    },
    facing(site, "y", "y", 0),
    facing(site, "x", "x", 0),
  ];
}

/** Two parts meet end to end along `z` and top out at the same height. */
function meets(from: string, to: string): IArchetypePromise[] {
  return [
    {
      name: `${from} ends where ${to} begins`,
      read: {
        type: "distance",
        from: { parts: [from], align: { z: "max" } },
        to: { parts: [to], align: { z: "min" } },
        along: "z",
      },
      equals: 0,
      within: 1e-9,
    },
    {
      name: `${from} and ${to} top out at one height`,
      read: {
        type: "distance",
        from: { parts: [from], align: { y: "max" } },
        to: { parts: [to], align: { y: "max" } },
        along: "y",
      },
      equals: 0,
      within: 1e-9,
    },
  ];
}

/** What follows `;` in a name whose bound stands in for an authored size. */
const ESTIMATE: string = "is authored";

/** One site's place along an axis, read from another site or the origin. */
function relative(
  name: string,
  from: string | null,
  to: string,
  along: "x" | "y" | "z",
  bound: Pick<IArchetypePromise, "equals" | "least" | "most">,
): IArchetypePromise {
  return {
    name,
    read: {
      type: "distance",
      from: from === null ? { at: {} } : { site: from },
      to: { site: to },
      along,
    },
    ...bound,
    within: 1e-9,
  };
}

/** A site mirrors another across the origin along one axis. */
function mirrors(
  site: string,
  of: string,
  along: "x" | "y" | "z",
): IArchetypePromise {
  return relative(`${site} mirrors ${of} along ${along}`, null, site, along, {
    equals: {
      read: { type: "distance", from: { at: {} }, to: { site: of }, along },
      times: -1,
    },
  });
}

/** A site stands at the same place as another along one axis. */
function level(
  site: string,
  with_: string,
  along: "x" | "y" | "z",
): IArchetypePromise {
  return relative(`${site} lies level with ${with_} along ${along}`, with_, site, along, {
    equals: 0,
  });
}

/** A site lies on a drawn part's middle along one axis. */
function onPart(
  site: string,
  part: string,
  along: "x" | "y" | "z",
): IArchetypePromise {
  return {
    name: `${site} lies on ${part}'s middle along ${along}`,
    read: {
      type: "distance",
      from: {
        parts: [part],
        align:
          along === "x"
            ? { x: "center" }
            : along === "y"
              ? { y: "center" }
              : { z: "center" },
      },
      to: { site },
      along,
    },
    equals: 0,
    within: 1e-9,
  };
}

const DUMPSTER_FRONT: number = (40 + 15 / 16) * INCH;
const DUMPSTER_BACK: number = (45 + 1 / 4) * INCH;
const DUMPSTER_DEPTH: number = (39 + 3 / 4) * INCH;
const LEVER_RISE: number = (20 * Math.PI) / 180;

/** A small two-wheeled bin of an author's own sizes. */
function ownBin(
  change: Partial<Omit<LegacyBin.AutoMovieArchetypeBin.IWheelieBinParams, "kind" | "location">>,
) {
  return LegacyBin.AutoMovieArchetypeBin.create({
    kind: "wheelieBin",
    source: "specimen",
    width: 0.48,
    depth: 0.48,
    height: 0.86,
    top: 0.93,
    overallDepth: 0.555,
    handle: 0.34,
    wheel: 0.2,
    mass: 9.5,
    wall: 0.004,
    bar: 0.025,
    wheelWidth: 0.045,
    lidTravel: 120,
    ...change,
  });
}

/** A small dumpster of an author's own sizes. */
function ownDumpster(
  change: Partial<Omit<LegacyBin.AutoMovieArchetypeBin.IDumpsterParams, "kind" | "location">>,
) {
  return LegacyBin.AutoMovieArchetypeBin.create({
    kind: "dumpster",
    source: "specimen",
    width: 1.5,
    depth: 1,
    height: 0.9,
    top: 1.05,
    baseDepth: 0.8,
    mass: 150,
    pocketWidth: 0.1,
    pocketHeight: 0.15,
    ...change,
  });
}

/** The mounted and playground fixtures' cases. */
export const mountedFixtureCases: Readonly<Record<string, IArchetypeCase>> = {
  "seesaw-beam-seats": {
    create: seesaw,
    promises: [
      ...placedAt("beam", { x: 0, y: 0.55, z: 0 }),
      // The seats sit on the beam's middle line toward its two ends, each rider
      // facing the pivot.
      ...placedAt("frontSeat", { x: 0 }),
      ...placedAt("rearSeat", { x: 0 }),
      {
        name: `the front seat lies inboard of the beam's front end; its inset ${ESTIMATE}`,
        read: {
          type: "distance",
          from: { site: "frontSeat" },
          to: { parts: ["beam"], align: { z: "max" } },
          along: "z",
        },
        least: 0,
      },
      relative("the front seat lies ahead of the pivot", null, "frontSeat", "z", { least: 0 }),
      mirrors("rearSeat", "frontSeat", "z"),
      {
        name: `the front seat stands over the beam's top; its rise ${ESTIMATE}`,
        read: {
          type: "distance",
          from: { parts: ["beam"], align: { y: "max" } },
          to: { site: "frontSeat" },
          along: "y",
        },
        least: 0,
      },
      level("rearSeat", "frontSeat", "y"),
      facing("frontSeat", "z", "z", 180),
      facing("rearSeat", "z", "z", 0),
      facing("frontSeat", "y", "y", 0),
      facing("rearSeat", "y", "y", 0),
      // Each hand's place lies on its end's handle bar, which stands inboard of
      // the seat and above it; the hands take the rider's own left and right.
      ...(
        [
          ["frontLeftGrip", "frontHandleBar"],
          ["frontRightGrip", "frontHandleBar"],
          ["rearLeftGrip", "rearHandleBar"],
          ["rearRightGrip", "rearHandleBar"],
        ] as const
      ).flatMap(([handle, bar]) => [onPart(handle, bar, "y"), onPart(handle, bar, "z")]),
      relative(
        `the front handle bar stands inboard of the front seat; how far ${ESTIMATE}`,
        "frontSeat",
        "frontLeftGrip",
        "z",
        { most: 0 },
      ),
      relative(
        `the front handle bar stands above the front seat; how far ${ESTIMATE}`,
        "frontSeat",
        "frontLeftGrip",
        "y",
        { least: 0 },
      ),
      relative("the front rider's left handle is on -X", null, "frontLeftGrip", "x", {
        most: 0,
      }),
      mirrors("frontRightGrip", "frontLeftGrip", "x"),
      mirrors("rearLeftGrip", "frontLeftGrip", "x"),
      mirrors("rearLeftGrip", "frontLeftGrip", "z"),
      level("rearLeftGrip", "frontLeftGrip", "y"),
      mirrors("rearRightGrip", "rearLeftGrip", "x"),
    ],
  },
  "seesaw-front-end-down": {
    create: seesaw,
    state: travelEndState("beam"),
    promises: [
      travelPromise("beam"),
      {
        name: "the lowered end lies on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["beam"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: PLACED,
      },
      relative("the rear rider is up", "frontSeat", "rearSeat", "y", { least: 0.5 }),
    ],
  },
  "swing-seat-chains": {
    create: swing,
    promises: [
      {
        name: "the seat hangs its pivot height less its clearance below the pivot",
        read: { type: "distance", from: { site: "swing" }, to: { site: "seat" }, along: "y" },
        equals: -2,
        within: 1e-9,
      },
      // The seat contact sits at the middle of its front edge, +Z the way the
      // sitter faces.
      ...placedAt("seat", { x: 0, y: 0.4, z: 0.085 }),
      facing("seat", "z", "z", 0),
      {
        name: "the seat is as wide as the swing says",
        read: { type: "size", site: "seat", of: "width" },
        equals: SWING_INPUTS.seatWidth,
        within: 1e-12,
      },
      {
        name: "the seat is as deep as the swing says",
        read: { type: "size", site: "seat", of: "depth" },
        equals: SWING_INPUTS.seatDepth,
        within: 1e-12,
      },
      // The chains are gripped the swing's grip height above the seat, at its
      // sides.
      ...placedAt("leftChain", { x: 0.225, y: 1, z: 0 }),
      ...placedAt("rightChain", { x: -0.225, y: 1, z: 0 }),
    ],
  },
  "swing-seat-back": {
    create: swing,
    state: { swing: 30 },
    promises: [
      // Two metres of chain at 30 degrees, and the front edge ahead of them.
      ...placedAt("seat", {
        x: 0,
        y: 2.4 - 2 * AutoMovieGeometryMath.cos(Math.PI / 6) - 0.085 * 0.5,
        z: -1 + 0.085 * AutoMovieGeometryMath.cos(Math.PI / 6),
      }),
    ],
  },
  "roundabout-disc-bars": {
    create: roundabout,
    promises: [
      // Four grab bars a quarter turn apart from +Z toward +X, each hold on its
      // upright post's axis inboard of the 1.5 m rim and over the 0.2 m
      // platform, whose contact faces out along its radius with its line
      // upright.
      ...placedAt("bar0", { x: 0 }),
      ...placedAt("bar1", { z: 0 }),
      ...placedAt("bar2", { x: 0 }),
      ...placedAt("bar3", { z: 0 }),
      ...[0, 1, 2, 3].flatMap((k) => [
        onPart(`bar${k}`, `bar${k}Post`, "x"),
        onPart(`bar${k}`, `bar${k}Post`, "z"),
      ]),
      relative(`bar0 stands inboard of the rim; how far ${ESTIMATE}`, null, "bar0", "z", {
        least: 0,
        most: 1.5,
      }),
      {
        name: "bar1 stands as far out as bar0, a quarter turn on",
        read: { type: "distance", from: { at: {} }, to: { site: "bar1" }, along: "x" },
        equals: { read: { type: "distance", from: { at: {} }, to: { site: "bar0" }, along: "z" } },
        within: 1e-9,
      },
      mirrors("bar2", "bar0", "z"),
      mirrors("bar3", "bar1", "x"),
      relative(`bar0 stands over the platform; how high ${ESTIMATE}`, "platform", "bar0", "y", {
        least: 0,
      }),
      ...["bar1", "bar2", "bar3"].map((bar) => level(bar, "bar0", "y")),
      facing("bar0", "y", "z", 0),
      facing("bar1", "y", "x", 0),
      facing("bar2", "y", "z", 180),
      facing("bar3", "y", "x", 180),
      ...["bar0", "bar1", "bar2", "bar3"].map((bar) => facing(bar, "x", "y", 0)),
      ...placedAt("platform", { x: 0, y: 0.2, z: 0 }),
    ],
  },
  "roundabout-turned-a-quarter": {
    create: roundabout,
    state: { disc: 90 },
    promises: [
      ...placedAt("bar0", { x: 1.4, z: 0 }),
      facing("bar0", "y", "x", 0),
    ],
  },
  "bar-high": {
    // FIG Apparatus Norms: upper edge 280 cm, a 2.8 cm bar 240 cm between the
    // attachments.
    create: () =>
      AutoMovieArchetypeHandrailBar.part({
        ...MOUNTED_FIXTURE_INPUTS.bar.high,
        height: 2.8,
      }),
    promises: [
      ...placedAt("bar", { y: 2.8 - 0.014 }),
      {
        name: "the bar is 2.4 m between its attachments",
        read: { type: "size", site: "bar", of: "length" },
        equals: 2.4,
      },
      {
        name: "the bar is 2.8 cm thick",
        read: { type: "size", site: "bar", of: "aperture" },
        equals: 0.028,
      },
    ],
  },
  ...Object.fromEntries(
    (
      [
        // 604.5: at least 36 in on the rear wall and 42 in on the side wall.
        ["rear", 0.915],
        ["side", 1.065],
      ] as const
    ).map(([wall, length]): [string, IArchetypeCase] => [
      `bar-grab-${wall}`,
      {
        create: () =>
          AutoMovieArchetypeHandrailBar.part({
            ...MOUNTED_FIXTURE_INPUTS.bar.grab,
            wall,
            diameter: 0.04,
            height: 0.9,
          }),
        promises: [
          {
            name: `the ${wall}-wall grab bar has its wall's least length`,
            read: { type: "size", site: "bar", of: "length" },
            equals: length,
          },
          // 609.4: the top of the gripping surface at the authored height.
          ...placedAt("bar", { y: 0.9 - 0.02 }),
          // 609.3: each support runs from the bar's axis back to the wall 38 mm
          // behind its back face.
          ...["support-left", "support-right"].flatMap(
            (support): IArchetypePromise[] => [
              {
                name: `${support} runs from the bar's axis`,
                read: {
                  type: "distance",
                  from: { site: "bar" },
                  to: { parts: [support], align: { z: "max" } },
                  along: "z",
                },
                equals: 0,
              },
              {
                name: `${support} reaches the wall 38 mm behind the bar's back face`,
                read: { type: "extent", parts: [support], along: "z" },
                equals: BAR_REFERENCE.gap + 0.02,
              },
            ],
          ),
        ],
      },
    ]),
  ),
  "bar-high-of-an-own-size": {
    create: () => ownBar({}),
    promises: [
      ...placedAt("bar", { x: 0, y: 1.9 - 0.017, z: 0 }),
      {
        name: "a low bar is as long as its author says",
        read: { type: "size", site: "bar", of: "length" },
        equals: 1.2,
      },
      {
        name: "a post is as thick as its author says",
        read: { type: "extent", parts: ["support-left"], along: "z" },
        equals: 0.08,
        within: PLACED,
      },
      {
        name: "the posts stand on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "bar-grab-of-an-own-size": {
    create: () => ownGrab({}),
    promises: [
      {
        name: "a short grab bar is as long as its author says",
        read: { type: "size", site: "bar", of: "length" },
        equals: 0.45,
      },
      {
        name: "it stands off its wall by its author's gap",
        read: {
          type: "distance",
          from: { parts: ["support-left"], align: { z: "min" } },
          to: { parts: ["bar"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.06,
        within: PLACED,
      },
    ],
  },
  ...faultyCases(ownBar, {
    "bar-high-with-posts-that-meet": [{ post: 1.3 }, "enters"],
    "bar-high-on-a-wall": [{ wall: "rear" }, "Unknown option on wall"],
  }),
  ...faultyCases(ownGrab, {
    "bar-grab-measured-and-on-a-wall": [{ wall: "rear" }, "Unknown option on wall"],
  }),
  "bar-of-its-own-form": {
    create: () => formedBar({}),
    promises: [
      {
        name: "a bar without a name here stands off its wall by its author's gap",
        read: {
          type: "distance",
          from: { parts: ["support-left"], align: { z: "min" } },
          to: { parts: ["bar"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.25,
        within: PLACED,
      },
    ],
  },
  ...faultyCases(formedBar, {
    "bar-of-its-own-form-without-a-length": [{ length: undefined }, "The bar has a length."],
  }),
  "board-of-its-own-form": {
    create: () => formedBoard({}),
    promises: [
      {
        name: "a board without a name here has the tray its author gives it",
        read: { type: "extent", parts: ["tray"], along: "z" },
        equals: 0.08,
        within: PLACED,
      },
    ],
  },
  ...faultyCases(formedBoard, {
    "board-of-its-own-form-without-a-mount": [
      { mount: undefined },
      "The board's bottom edge hangs at or above the floor.",
    ],
  }),
  "wall-of-its-own-form": {
    create: () => {
      const { kind: _kind, ...sizes } = WALL_INPUTS.low;
      return AutoMovieArchetypeWall.part({
        form: { name: "planter wall", seat: true },
        ...sizes,
      });
    },
    promises: [
      {
        name: "a wall without a name here is sat on where its author says so",
        read: { type: "distance", from: { at: {} }, to: { site: "seat" }, along: "y" },
        equals: WALL_INPUTS.low.height,
        within: 1e-9,
      },
    ],
  },
  "sandbag-that-lies-straight": {
    create: () => asPartCase("case", AutoMovieArchetypeSandbag.part(OBSTACLE_INPUTS.sandbag), { seed: 3 }),
    promises: [
      {
        name: "a bag without a sag is as thick along its whole length",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
    ],
  },
  "rope-that-runs-straight": {
    create: () => AutoMovieArchetypeRopeStanchions.part(OBSTACLE_INPUTS.ropeAndPosts),
    promises: [
      {
        name: "a rope without a sag is no higher than it is thick",
        read: { type: "extent", parts: ["rope"], along: "y" },
        equals: OBSTACLE_INPUTS.ropeAndPosts.ropeDiameter,
        within: FACET,
      },
    ],
  },
  "bar-high-with-a-gap": { create: () => ownBar({ gap: 0.04 }), faults: true },
  "bar-high-published-of-another-height": {
    create: () => ownBar({ source: "published" }),
    faults: true,
  },
  "bar-grab-in-its-wall": { create: () => ownGrab({ gap: 0 }), faults: true },
  "bin-wheelie-240": {
    // SULO 240 litre: bin depth 660 mm, total depth 730 mm, bin height 990 mm,
    // handle 400 mm, 12.5 kg; the lid hinges at the back edge of its 1060 mm top.
    create: () =>
      AutoMovieArchetypeBin.part({
        kind: "wheelieBin",
        model: "240L",
      }),
    promises: [
      // The bar is 30 mm thick, its back at the total depth and its top level
      // with the body's.
      ...placedAt("grip", { x: 0, y: BIN_MODELS.wheelieBin["240L"].height - 0.015, z: BIN_MODELS.wheelieBin["240L"].depth / 2 - BIN_MODELS.wheelieBin["240L"].overallDepth + 0.015 }),
      {
        name: "the bin is its catalogue depth from its front to its handle",
        read: { type: "extent", along: "z" },
        equals: BIN_MODELS.wheelieBin["240L"].overallDepth,
        within: FACET,
      },
      {
        name: "the handle hangs on the body",
        read: { type: "gap", from: ["handle"], to: ["arm-left"] },
        equals: 0,
        within: FACET,
      },
      {
        name: "a wheel stands on the ground beside the body",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["wheel-left"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: FACET,
      },
      {
        name: "a wheel turns clear of the body",
        read: { type: "gap", from: ["wheel-left"], to: ["body"] },
        least: 0.002,
      },
      {
        name: "a line dropped into the bin meets nothing above its floor",
        read: {
          type: "crossings",
          from: { at: { x: 0, y: 0.9, z: 0.1 } },
          to: { at: { x: 0, y: 0.006, z: 0.1 } },
        },
        equals: 0,
      },
      {
        // The floor is 5 mm thick. A bent outline is meshed in prisms, whose
        // inner faces a line meets too.
        name: "the bin has a floor",
        read: {
          type: "crossings",
          from: { at: { x: 0, y: 0.006, z: 0.1 } },
          to: { at: { x: 0, y: -0.1, z: 0.1 } },
          parts: ["body"],
        },
        least: 2,
      },
      {
        name: "the handle is 400 mm wide",
        read: { type: "size", site: "grip", of: "length" },
        equals: BIN_MODELS.wheelieBin["240L"].handle,
      },
      ...placedAt("lid", { x: 0, y: BIN_MODELS.wheelieBin["240L"].top, z: -BIN_MODELS.wheelieBin["240L"].depth / 2 }),
      {
        name: "the bin weighs 12.5 kg",
        read: { type: "mass" },
        equals: BIN_MODELS.wheelieBin["240L"].mass,
      },
    ],
  },
  "bin-wheelie-240-open": {
    create: () =>
      AutoMovieArchetypeBin.part({
        kind: "wheelieBin",
        model: "240L",
      }),
    state: { lid: 180 },
    promises: [
      {
        name: "the opened lid lies back over the handle",
        read: { type: "gap", from: ["lid"], to: ["handle"] },
        least: 0.01,
      },
      {
        name: "the open bin is open from above",
        read: {
          type: "crossings",
          from: { at: { x: 0, y: 2, z: 0.1 } },
          to: { at: { x: 0, y: 0.5, z: 0.1 } },
        },
        equals: 0,
      },
    ],
  },
  "bin-wheelie-lid-through-its-handle": {
    create: () =>
      AutoMovieArchetypeBin.part({
        kind: "wheelieBin",
        model: "240L",
        lidTravel: 270,
      }),
    faults: "lid enters",
  },
  "bin-wheelie-of-an-own-size-open": {
    create: () => ownBin({}),
    state: travelEndState("lid"),
    promises: [
      travelPromise("lid"),
      {
        name: "the bin is its stated depth from its front to its handle",
        read: {
          type: "distance",
          from: { parts: ["handle"], align: { z: "min" } },
          to: { parts: ["body"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "overallDepth" } },
        within: 1e-9,
      },
      {
        name: "the opened lid clears the handle",
        read: { type: "gap", from: ["lid"], to: ["handle"] },
        least: 0.05,
      },
    ],
  },
  "bin-dumpster-of-an-own-size": {
    create: () => ownDumpster({}),
    promises: [
      {
        name: "the dumpster is as wide as stated over its fork pockets",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "a fork passes through the pocket's walls",
        read: { type: "size", site: "pocket-left", of: "width" },
        equals: 0.1 - 2 * 0.004,
        within: 1e-9,
      },
      {
        name: "a line along a pocket meets nothing",
        read: {
          type: "crossings",
          from: { site: "pocket-left", offset: { z: 1 } },
          to: { site: "pocket-left", offset: { z: -1 } },
        },
        equals: 0,
      },
    ],
  },
  ...faultyCases(ownBin, {
    "bin-wheelie-with-its-handle-in-its-body": [{ bar: 0.08 }, "handle enters"],
    "bin-wheelie-with-a-handle-wider-than-its-body": [{ handle: 0.52 }, "arm-left reaches"],
    "bin-wheelie-with-a-handle-of-one-arm": [{ handle: 0.04 }, "arm-left enters"],
    "bin-wheelie-with-wheels-as-wide-as-itself": [{ wheelWidth: 0.22 }, "bracket-left enters"],
    "bin-wheelie-without-room-over-its-wheels": [{ wheel: 0.47 }, "leaves no room within its outline"],
    "bin-wheelie-with-its-lid-in-its-body": [{ top: 0.8 }, "The lid lies over the body's upper edge."],
    "bin-wheelie-measured-and-catalogued": [{ model: "240L" }, "Unknown option on model"],
  }),
  ...faultyCases(ownDumpster, {
    "bin-dumpster-of-pockets-alone": [{ pocketWidth: 0.75 }, "Extrusion depth must be positive"],
    "bin-dumpster-with-pockets-over-its-edge": [{ pocketHeight: 0.6 }, "pocket-left reaches"],
  }),
  "bin-dumpster-2yd": {
    // Wastequip 2 yd: the lid slopes from the back height to the front height.
    create: () =>
      AutoMovieArchetypeBin.part({
        kind: "dumpster",
        model: "2yd",
      }),
    promises: [
      ...placedAt("lid", {
        x: 0,
        y: DUMPSTER_BACK - 0.03,
        z: -DUMPSTER_DEPTH / 2,
      }),
      // The front face is the upper half of the body, over the narrower base.
      ...placedAt("face", {
        x: 0,
        y: 0.75 * (DUMPSTER_FRONT - 0.03),
        z: DUMPSTER_DEPTH / 2,
      }),
      {
        name: "the base is narrower than the lid",
        read: {
          type: "crossings",
          from: { at: { x: 0, y: 0.1, z: DUMPSTER_DEPTH / 2 } },
          to: { at: { x: 0, y: 0.1, z: DUMPSTER_DEPTH / 2 - 0.1 } },
        },
        equals: 0,
      },
      {
        name: "the dumpster weighs 505 lb",
        read: { type: "mass" },
        equals: 505 * AutoMovieArchetypeUnits.POUND,
      },
    ],
  },
  "board-whiteboard": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBoard.part(
        {
          ...MOUNTED_FIXTURE_INPUTS.board.whiteboard,
        }), { seed: 3 }),
    promises: [
      {
        name: "a whiteboard's base hangs at 915 mm",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["board"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.915,
        within: PLACED,
      },
      {
        name: "its tray stands 3 1/8 in out",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "z",
        },
        equals: (3 + 1 / 8) * INCH,
        within: PLACED,
      },
    ],
  },
  "board-blackboard": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBoard.part(
        {
          ...MOUNTED_FIXTURE_INPUTS.board.blackboard,
        }), { seed: 3 }),
    promises: [
      {
        name: "a blackboard's base hangs where it is mounted",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["board"], align: { y: "min" } },
          along: "y",
        },
        equals: MOUNTED_FIXTURE_INPUTS.board.blackboard.mount,
        within: PLACED,
      },
    ],
  },
  "board-specimen": {
    create: () => specimenBoard(),
    promises: [
      {
        name: "a measured board is as wide as its author says",
        read: { type: "extent", parts: ["board"], along: "x" },
        equals: 1.1,
        within: PLACED,
      },
      {
        name: "a measured board's tray has its author's front",
        read: { type: "extent", parts: ["tray"], along: "y" },
        equals: 0.035,
        within: PLACED,
      },
      {
        name: "a measured board hangs where its author says",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "y" },
        equals: 0.7 + 0.9 / 2,
        within: PLACED,
      },
    ],
  },
  "board-specimen-of-a-catalogue-size": {
    create: () => specimenBoard({ size: "48-15/32x72-1/2" }),
    faults: "Unknown option on size",
  },
  "board-specimen-without-its-width": {
    create: () => specimenBoard({ width: undefined }),
    faults: true,
  },
  "board-published-of-another-width": {
    create: () =>
      AutoMovieArchetypeBoard.part({
        ...MOUNTED_FIXTURE_INPUTS.board.whiteboard,
        size: "48-15/32x72-1/2",
        width: 1.1,
      }),
    faults: true,
  },
  "control-lever-80": {
    // DIN 6337 80 mm lever: hub b 14.5 mm along the bore, ball d5 20 mm, 53 g,
    // its ball its length l1 from the hub, risen 20 degrees off the panel.
    create: () =>
      AutoMovieArchetypeControl.part({
        kind: "lever",
        lever: "80",
        height: 1,
      }),
    promises: [
      ...placedAt("knob", {
        x: 0,
        y: 1 + 0.08 * AutoMovieGeometryMath.cos(LEVER_RISE),
        z: 0.0145 / 2 + 0.08 * AutoMovieGeometryMath.sin(LEVER_RISE),
      }),
      ...placedAt("shaft", { x: 0, y: 1, z: 0 }),
      {
        name: "the ball is 20 mm across",
        read: { type: "size", site: "knob", of: "aperture" },
        equals: 0.02,
      },
      { name: "the lever weighs 53 g", read: { type: "mass" }, equals: 0.053 },
    ],
  },
  "control-selector-dial": {
    // Harmony XB4 selector head: 27 mm proud, 45 degrees each way, 40 g.
    create: () =>
      AutoMovieArchetypeControl.part({
        kind: "dial",
        height: 1,
      }),
    promises: [
      ...placedAt("dial", { x: 0, y: 1, z: 0.027 }),
      {
        name: "the head turns 45 degrees one way",
        read: { type: "size", site: "dial", of: "travel" },
        equals: 45,
      },
      {
        name: "and 45 degrees the other",
        read: { type: "size", site: "dial", of: "reverse" },
        equals: 45,
      },
      { name: "the selector weighs 40 g", read: { type: "mass" }, equals: 0.04 },
      {
        name: "its bar stands on the bezel and ends where the head does",
        read: { type: "extent", along: "z" },
        equals: 0.027,
        within: 1e-9,
      },
      {
        name: "its bar stays within the head",
        read: { type: "extent", along: "y" },
        equals: 0.0285,
        within: PLACED,
      },
    ],
  },
  "control-selector-turned": {
    create: () => dial({}),
    state: travelEndState("dial"),
    promises: [
      travelPromise("dial"),
      {
        name: "a dial turned a quarter carries its bar round",
        read: { type: "extent", parts: ["bar"], along: "x" },
        equals: DIAL_BUILD.barLength * 0.06,
        within: 1e-6,
      },
    ],
  },
  "control-lever-without-a-stop": {
    create: () => lever({}),
    state: { shaft: 270 },
    promises: [
      {
        name: "a lever without a stop turns three quarters round to its right",
        read: { type: "distance", from: { at: {} }, to: { site: "knob" }, along: "x" },
        equals: 0.2 * AutoMovieGeometryMath.cos((10 * Math.PI) / 180),
        within: 1e-6,
      },
    ],
  },
  "control-lever-with-a-stop": {
    create: () => lever({ turn: 60, reverse: 30 }),
    state: travelEndState("shaft"),
    promises: [
      travelPromise("shaft"),
      {
        name: "a lever turned 60 degrees leans to its left",
        read: { type: "distance", from: { at: {} }, to: { site: "knob" }, along: "x" },
        equals: -0.2 * AutoMovieGeometryMath.cos((10 * Math.PI) / 180) * AutoMovieGeometryMath.sin(Math.PI / 3),
        within: 1e-6,
      },
    ],
  },
  ...faultyCases(lever, {
    "control-lever-shorter-than-its-hub": [{ length: 0.03 }, "The knob lies beyond the hub."],
    "control-lever-measured-and-catalogued": [{ lever: "80" }, "Unknown option on lever"],
  }),
  "control-dial-with-a-short-bar": {
    create: () => dial({ build: { barLength: 0.5 } }),
    promises: [
      {
        name: "the bar is as long as its author says",
        read: { type: "extent", parts: ["bar"], along: "y" },
        equals: 0.03,
        within: 1e-9,
      },
    ],
  },
  "control-dial-published-of-another-head": {
    create: () => dial({ source: "published" }),
    faults: true,
  },
  "mirror-wall": {
    create: () => asPartCase("case", AutoMovieArchetypeMirror.part(MIRROR_INPUTS.wall), { seed: 3 }),
    promises: [
      {
        name: "the glass's bottom edge hangs at the ADA's 40 in",
        // The glass is the `face` surface, centred half its height above its
        // bottom edge.
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "height" },
          times: 0.5,
          plus: (40 - 0.75) * INCH,
        },
        within: PLACED,
      },
      {
        name: "the frame spans the catalogue width",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: PLACED,
      },
      {
        name: "the frame spans the catalogue height",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: PLACED,
      },
      {
        name: "the reflecting surface excludes both side rails",
        read: { type: "size", site: "face", of: "width" },
        equals: { read: { type: "dimension", id: "width" }, plus: -1.5 * INCH },
        within: PLACED,
      },
      {
        name: "the reflecting surface excludes both end rails",
        read: { type: "size", site: "face", of: "depth" },
        equals: { read: { type: "dimension", id: "height" }, plus: -1.5 * INCH },
        within: PLACED,
      },
      {
        name: "its face stands 3/4 in off the wall",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "z",
        },
        equals: 0.75 * INCH,
        within: PLACED,
      },
    ],
  },
  "mirror-wall-specimen": {
    create: () =>
      LegacyMirror.AutoMovieArchetypeMirror.create({
        ...MIRROR_INPUTS.wall,
        source: "specimen",
        width: 0.5,
        height: 1.2,
        frame: 0.04,
        offset: 0.03,
      }),
    promises: [
      {
        name: "a measured mirror's glass lies inside its frame",
        read: { type: "size", site: "face", of: "width" },
        equals: 0.42,
        within: PLACED,
      },
      {
        name: "a measured mirror stands off the wall by its author's depth",
        read: { type: "extent", along: "z" },
        equals: 0.03,
        within: PLACED,
      },
    ],
  },
  "mirror-wall-all-frame": {
    create: () =>
      LegacyMirror.AutoMovieArchetypeMirror.create({
        ...MIRROR_INPUTS.wall,
        source: "specimen",
        width: 0.5,
        height: 1.2,
        frame: 0.25,
        offset: 0.03,
      }),
    faults: "The frame leaves a glass to look into.",
  },
  "mirror-wall-glass": {
    create: () => asPartCase("case", AutoMovieArchetypeMirror.part(MIRROR_INPUTS.wall), { seed: 3 }),
    promises: [
      {
        name: "the glass is 1/4 in thick",
        read: { type: "extent", parts: ["glass"], along: "z" },
        equals: 0.25 * INCH,
        within: 1e-9,
      },
      {
        name: "the glass is flush with its frame",
        read: {
          type: "distance",
          from: { parts: ["frame"], align: { z: "max" } },
          to: { parts: ["glass"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "nothing but glass lies behind its middle",
        read: {
          type: "crossings",
          from: { at: { x: 0, y: 40 * INCH + 0.2, z: 1 } },
          to: { at: { x: 0, y: 40 * INCH + 0.2, z: -1 } },
          parts: ["frame"],
        },
        equals: 0,
      },
    ],
  },
  "mirror-cheval-tilted-forward": {
    create: () => standingMirror({}),
    state: travelEndState("tilt"),
    promises: [
      travelPromise("tilt"),
      {
        name: "the tilted glass faces 20 degrees down",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "y" },
        equals: 110,
        within: 1e-6,
      },
      {
        name: "the tilted panel clears its posts, feet and rail",
        read: {
          type: "gap",
          from: ["panel", "glass"],
          to: ["post-left", "post-right", "foot-left", "foot-right", "rail"],
        },
        least: 0.002,
      },
    ],
  },
  "mirror-cheval-tilted-back": {
    create: () => standingMirror({ pivot: 1 }),
    state: travelEndState("tilt", "reverse"),
    promises: [
      travelPromise("tilt", "reverse"),
      {
        name: "the glass tilted back faces 20 degrees up",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "y" },
        equals: 70,
        within: 1e-6,
      },
    ],
  },
  "mirror-cheval-with-more-room": {
    create: () =>
      AutoMovieArchetypeMirror.part({ ...MIRROR_INPUTS.cheval, build: { play: 0.01 } }),
    promises: [
      {
        name: "the panel hangs a centimetre off its posts",
        read: { type: "gap", from: ["panel"], to: ["post-left"] },
        equals: 0.01,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(standingMirror, {
    "mirror-cheval-all-post": [{ post: 0.26 }, "The two posts leave room for a glass between them."],
    "mirror-cheval-pinned-over-its-top": [{ pivot: 1.7 }, "The panel hangs on pins under its upper edge."],
    "mirror-cheval-all-glass": [{ glass: 0.03 }, "The glass has a board behind it."],
  }),
  "mirror-cheval-specimen": {
    create: () =>
      LegacyMirror.AutoMovieArchetypeMirror.create({
        ...MIRROR_INPUTS.cheval,
        source: "specimen",
        width: 0.4,
        height: 1.5,
        depth: 0.45,
      }),
    promises: [
      {
        name: "a measured cheval mirror stands as high as its author says",
        read: { type: "extent", along: "y" },
        equals: 1.5,
        within: PLACED,
      },
    ],
  },
  "mirror-cheval": {
    // IKEA IKORNNES: 52 by 167 by 52 cm.
    create: () => asPartCase("case", AutoMovieArchetypeMirror.part(MIRROR_INPUTS.cheval), { seed: 3 }),
    promises: (["x", "y", "z"] as const).map(
      (axis, k): IArchetypePromise => ({
        name: `the cheval mirror is ${[0.52, 1.67, 0.52][k]} m along ${axis}`,
        read: { type: "extent", along: axis },
        equals: [0.52, 1.67, 0.52][k],
        within: PLACED,
      }),
    ),
  },
  "bell-frame": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBellFrame.part(
        {
          ...MOUNTED_FIXTURE_INPUTS.bellFrame,
        }), { seed: 71 }),
    promises: [
      {
        name: "the front step lies on the plinth's top",
        read: {
          type: "distance",
          from: { parts: ["plinth"], align: { y: "max" } },
          to: { site: "step" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the front step spans the plinth across",
        read: { type: "size", site: "step", of: "width" },
        equals: { read: { type: "extent", parts: ["plinth"], along: "x" } },
        within: 1e-9,
      },
      {
        name: "the front step is centred across the plinth",
        read: {
          type: "distance",
          from: { parts: ["plinth"] },
          to: { site: "step" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the front step starts where the front posts end",
        read: {
          type: "distance",
          from: { parts: ["post--1-1", "post-1-1"], align: { z: "max" } },
          to: { site: "step" },
          along: "z",
        },
        equals: { read: { type: "size", site: "step", of: "depth" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "the front step ends at the plinth's front",
        read: {
          type: "distance",
          from: { site: "step" },
          to: { parts: ["plinth"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "size", site: "step", of: "depth" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "the frame stands on the ground, its plinth the lowest part",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["plinth"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the frame stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the canopy tops the frame",
        read: {
          type: "distance",
          from: { parts: ["canopy"], align: { y: "max" } },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the canopy stands over the bell's shoulder",
        read: {
          type: "distance",
          from: { parts: ["bell-shoulder"], align: { y: "max" } },
          to: { parts: ["canopy"], align: { y: "min" } },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the bell flares wider than its shoulder",
        read: { type: "extent", parts: ["bell-flare"], along: "x" },
        least: { read: { type: "extent", parts: ["bell-shoulder"], along: "x" } },
      },
      {
        name: "the clapper hangs above the plinth",
        read: {
          type: "distance",
          from: { parts: ["plinth"], align: { y: "max" } },
          to: { parts: ["clapper"], align: { y: "min" } },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the clapper hangs free in the hollow bell",
        read: {
          type: "gap",
          from: ["clapper", "clapper-rod"],
          to: ["bell-shoulder", "bell-flare", "bell-lip"],
        },
        least: 0.01,
      },
      {
        name: "the bell hangs clear of its frame",
        read: { type: "gap", from: BELL, to: BELL_POSTS },
        least: 0.01,
      },
    ],
  },
  "bell-frame-swung": {
    create: bellFrame,
    state: { bell: MOUNTED_FIXTURE_INPUTS.bellFrame.bellTravel },
    promises: [
      {
        name: "the swung bell clears the posts, the beam and the plinth",
        read: { type: "gap", from: BELL, to: BELL_POSTS },
        least: 0.01,
      },
      {
        name: "the clapper rides the bell",
        read: {
          type: "gap",
          from: ["clapper"],
          to: ["bell-lip"],
        },
        least: 0.01,
      },
    ],
  },
  "bell-frame-struck": {
    create: bellFrame,
    state: { clapper: MOUNTED_FIXTURE_INPUTS.bellFrame.clapperTravel },
    promises: [
      {
        name: "the clapper reaches the lip",
        read: { type: "gap", from: ["clapper"], to: ["bell-lip"] },
        most: 0.01,
      },
      {
        name: "the clapper stays off the flare above the lip",
        read: { type: "gap", from: ["clapper"], to: ["bell-flare"] },
        least: 0.001,
      },
    ],
  },
  "bell-frame-with-its-author's-bell": {
    create: () => bellFrame({ bell: { waist: 0.7, crown: 0.5, ball: 0.1, iron: 0.04 } }),
    state: travelEndState({ bell: "travel", clapper: "reverse" }),
    promises: [
      {
        name: "the bell's waist is as wide as its author says",
        read: { type: "extent", parts: ["bell-shoulder"], along: "x" },
        equals: 0.7 * MOUNTED_FIXTURE_INPUTS.bellFrame.bellDiameter,
        within: 2 * FACET,
      },
      {
        name: "the clapper's ball is as thick as its author says",
        read: { type: "extent", parts: ["clapper"], along: "x" },
        equals: 0.1 * MOUNTED_FIXTURE_INPUTS.bellFrame.bellDiameter,
        within: 2 * FACET,
      },
      {
        name: "the swung bell clears its hangers",
        read: { type: "gap", from: BELL, to: ["hanger--1", "hanger-1", "axle"] },
        least: 0.01,
      },
    ],
  },
  ...faultyCases<
    Partial<Record<AutoMovieArchetypeBellFrame.AuthoredDimension, number>> & {
      bell?: Partial<AutoMovieArchetypeBellFrame.IBellForm>;
    }
  >(bellFrame, {
    "bell-frame-bell-against-its-hangers": [{ bell: { yoke: 0.02 } }, "enters"],
    "bell-frame-low-eaves": [
      { width: 2, height: 0.7 },
      "bell-lip reaches",
    ],
    "bell-frame-bell-as-wide-as-its-posts": [
      { bellDiameter: 1.3 },
      "bell-lip enters",
    ],
    "bell-frame-long-clapper": [
      { clapperLength: 1.7, clapperTravel: 5 },
      "clapper stands",
    ],
    "bell-frame-solid-bell": [
      { bellWall: 0.2 },
      "The bell is hollow up to its crown.",
    ],
    "bell-frame-clapper-through-the-lip": [
      { clapperTravel: 35 },
      "clapper enters",
    ],
    "bell-frame-short-clapper": [
      { clapperLength: 0.5 },
      "The struck clapper hangs down to the lip.",
    ],
    "bell-frame-posts-that-meet": [
      { depth: 0.28 },
      "The side beams run from post to post.",
    ],
  }),
  "loading-tower": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeLoadingTower.part(
        {
          ...MOUNTED_FIXTURE_INPUTS.loadingTower,
        }), { seed: 3 }),
    promises: [
      ...onSlab("boarding", "boarding"),
      ...onSlab("platform", "platform"),
      ...onSlab("gangway", "gangway"),
      ...meets("boarding", "lower-floor"),
      ...meets("platform", "gangway"),
      {
        name: "the door's clear opening starts at the left front jamb",
        read: {
          type: "distance",
          from: { parts: ["front-jamb-left"], align: { x: "max" } },
          to: { site: "door" },
          along: "x",
        },
        equals: { read: { type: "size", site: "door", of: "width" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "and ends at the right front jamb",
        read: {
          type: "distance",
          from: { site: "door" },
          to: { parts: ["front-jamb-right"], align: { x: "min" } },
          along: "x",
        },
        equals: { read: { type: "size", site: "door", of: "width" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "the door's clear height reaches the lintel",
        read: {
          type: "distance",
          from: { site: "door" },
          to: { parts: ["door-lintel"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "size", site: "door", of: "height" } },
        within: 1e-9,
      },
      {
        name: "the door's threshold is the platform's top",
        read: {
          type: "distance",
          from: { parts: ["platform"], align: { y: "max" } },
          to: { site: "door" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the door's threshold is at the gangway's near end",
        read: {
          type: "distance",
          from: { parts: ["gangway"], align: { z: "min" } },
          to: { site: "door" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      facing("door", "z", "z", 0),
      {
        name: "the door is as wide as its author says",
        read: { type: "size", site: "door", of: "width" },
        equals: MOUNTED_FIXTURE_INPUTS.loadingTower.doorWidth,
        within: 1e-9,
      },
      {
        name: "the tower's walls stand flush with its width",
        read: {
          type: "extent",
          parts: ["lower-side-left", "lower-side-right"],
          along: "x",
        },
        equals: MOUNTED_FIXTURE_INPUTS.loadingTower.width,
        within: 1e-9,
      },
      {
        name: "the wheels of one side stand apart",
        read: {
          type: "gap",
          from: ["wheel-left-rear"],
          to: ["wheel-left-front"],
        },
        least: 0.01,
      },
      {
        name: "the wheels stand on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "loading-tower-rolling": {
    create: () => tower({ wheelbase: 1.4, hubRadius: 0.12, hubReach: 0.06 }),
    state: { "left-front-wheel": 200, "right-rear-wheel": 200 },
    promises: [
      {
        name: "the axles stand as far apart as stated",
        read: {
          type: "distance",
          from: { parts: ["wheel-left-rear"] },
          to: { parts: ["wheel-left-front"] },
          along: "z",
        },
        equals: 1.4,
        within: PLACED,
      },
      {
        name: "a turned wheel stays on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["wheel-left-front"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 2 * FACET,
      },
      {
        name: "a turned wheel stays beside its wall",
        read: { type: "gap", from: ["wheel-right-rear"], to: ["lower-side-right"] },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  ...faultyCases<
    Partial<Record<AutoMovieArchetypeLoadingTower.Dimension, number>>
  >(tower, {
    "loading-tower-hub-wider-than-its-wheel": [
      { hubRadius: 0.5 },
      "The hub is no wider than its wheel.",
    ],
    "loading-tower-door-wider-than-its-front": [
      { doorWidth: 2.1 },
      "The doorway opens between the side walls.",
    ],
    "loading-tower-platform-at-its-boarding": [
      { platformHeight: 0.4 },
      "The platform lies over the boarding floor.",
    ],
    "loading-tower-wheels-that-meet": [
      { depth: 1.5 },
      "The wheels of one side stand apart.",
    ],
  }),
};
