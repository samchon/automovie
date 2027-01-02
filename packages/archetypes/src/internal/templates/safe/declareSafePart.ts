import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSafe } from "../../../templates/furniture/AutoMovieArchetypeSafe";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const INCH: number = AutoMovieArchetypeUnits.INCH;
const MOST_COPIES = 0xffff_ffff;
const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);

/** Declare a hollow steel safe with its back at `Z = 0`, whose door fills its frame. */
export function declareSafePart(params: AutoMovieArchetypeSafe.IPartParams = {}): IAutoMoviePartAssembly {
  const { hinge = "left", shelves: asked = 0, build, handleTurn = 90, mass, drawings, ...stated } = params;
  const height: Measure = stated.height ?? 59.25 * INCH;
  const width: Measure = stated.width ?? 30 * INCH;
  const depth: Measure = stated.depth ?? 26 * INCH;
  const clearHeight: Measure = stated.clearHeight ?? 51.75 * INCH;
  const clearWidth: Measure = stated.clearWidth ?? (22 + 5 / 16) * INCH;
  const doorThick: Measure = stated.door ?? 4.75 * INCH;
  const wall: Measure = stated.wall ?? 0.05;
  const shelfThickness: Measure = stated.shelfThickness ?? 0.015;
  const swing: Measure = stated.swing ?? 110;
  const handleHeight: Measure = stated.handleHeight ?? 0.9;
  const handleInset: Measure = stated.handleInset ?? 0.16;
  const handleLength: Measure = stated.handleLength ?? 0.16;
  const handleDiameter: Measure = stated.handleDiameter ?? 0.02;
  const handleClearance: Measure = stated.handleClearance ?? 0.05;
  const dialHeight: Measure = stated.dialHeight ?? 1.1;
  const dialDiameter: Measure = stated.dialDiameter ?? 0.08;
  const dialDepth: Measure = stated.dialDepth ?? 0.03;

  const sign: 1 | -1 = hinge === "right" ? 1 : -1;
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const negX: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const back: Measure = AutoMovieArchetypeMeasure.difference(depth, doorThick);
  const stile: Measure = AutoMovieArchetypeMeasure.product([0.5, clearWidth]);
  const negStile: Measure = AutoMovieArchetypeMeasure.product([-1, stile]);
  const rail: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(height, clearHeight)]);
  const crown: Measure = AutoMovieArchetypeMeasure.difference(height, rail);
  const inner: Measure = AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, wall]));
  const hollow: Measure = AutoMovieArchetypeMeasure.difference(back, wall);
  const middle: Measure = AutoMovieArchetypeMeasure.sum([wall, AutoMovieArchetypeMeasure.product([0.5, hollow])]);
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const stand: Measure = AutoMovieArchetypeMeasure.sum([depth, handleClearance, radius]);
  const line: Measure = AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.difference(handleInset, stile)]);
  const spindle: Point = [line, handleHeight, stand];
  const dialPos: Point = [line, dialHeight, AutoMovieArchetypeMeasure.sum([depth, dialDepth])];
  const steel = AutoMovieArchetypeMatter.weighed("steel");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const doorPorts: Record<string, IAutoMoviePartPort> = {};
  const handlePorts: Record<string, IAutoMoviePartPort> = {};
  const dialPorts: Record<string, IAutoMoviePartPort> = {};
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addBlock = (member: string, mp: Record<string, IAutoMoviePartPort>, key: string, low: Point, high: Point, share: number): void => {
    const id = `${member}-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...steel,
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const mount = `solid-${key}`;
    mp[mount] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  const addTube = (
    member: string,
    mp: Record<string, IAutoMoviePartPort>,
    key: string,
    r: Measure,
    len: Measure,
    at: Point,
    out: readonly [number, number, number],
    share: number,
  ): void => {
    const id = `${member}-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...steel,
        shape: { type: "tube", stations: [{ y: 0, outer: r, inner: 0 }, { y: len, outer: r, inner: 0 }] },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const mount = `solid-${key}`;
    mp[mount] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing(at, out, out[0] !== 0 ? [0, 0, 1] : [1, 0, 0]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  const westIn = AutoMovieArchetypeMeasure.sum([negX, wall]);
  const eastIn = AutoMovieArchetypeMeasure.difference(x, wall);
  addBlock("body", bodyPorts, "left", [eastIn, 0, 0], [x, height, back], 50);
  addBlock("body", bodyPorts, "right", [negX, 0, 0], [westIn, height, back], 50);
  addBlock("body", bodyPorts, "back", [westIn, 0, 0], [eastIn, height, wall], 50);
  addBlock("body", bodyPorts, "bottom", [westIn, 0, wall], [eastIn, wall, back], 50);
  addBlock("body", bodyPorts, "roof", [westIn, AutoMovieArchetypeMeasure.difference(height, wall), wall], [eastIn, height, back], 50);
  addBlock("body", bodyPorts, "stileLeft", [stile, 0, back], [x, height, depth], 25);
  addBlock("body", bodyPorts, "stileRight", [negX, 0, back], [negStile, height, depth], 25);
  addBlock("body", bodyPorts, "railTop", [negStile, crown, back], [stile, height, depth], 13);
  addBlock("body", bodyPorts, "railBottom", [negStile, 0, back], [stile, rail, depth], 13);

  const insideSite: Site = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, wall, middle], [0, 1, 0], [1, 0, 0]), width: inner, depth: hollow });
  const topSite: Site = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, height, middle], [0, 1, 0], [1, 0, 0]), width: inner, depth: hollow });
  bodyPorts.inside = AutoMovieArchetypeLocalFrame.port(insideSite.frame, "support");
  bodyPorts.top = AutoMovieArchetypeLocalFrame.port(topSite.frame, "support");
  bodySites.inside = insideSite;
  bodySites.top = topSite;
  ports.inside = AutoMovieArchetypePart.ref("body", "inside");
  sites.inside = AutoMovieArchetypePart.ref("body", "inside");
  ports.top = AutoMovieArchetypePart.ref("body", "top");
  sites.top = AutoMovieArchetypePart.ref("body", "top");

  const doorFrame = AutoMovieArchetypeLocalFrame.facing(
    [AutoMovieArchetypeMeasure.product([sign, stile]), AutoMovieArchetypeMeasure.product([0.5, height]), depth],
    [0, sign, 0],
    [-sign, 0, 0],
  );
  bodyPorts.doorMount = AutoMovieArchetypeLocalFrame.port(doorFrame, "support");
  doorPorts.root = AutoMovieArchetypeLocalFrame.port(doorFrame, "base");
  addBlock("door", doorPorts, "leaf", [negStile, rail, back], [stile, crown, depth], 160);

  const handleFrame = AutoMovieArchetypeLocalFrame.facing(spindle, [0, 0, -sign], [sign, 0, 0]);
  doorPorts.handleMount = AutoMovieArchetypeLocalFrame.port(handleFrame, "support");
  handlePorts.root = AutoMovieArchetypeLocalFrame.port(handleFrame, "base");
  addTube("handle", handlePorts, "spindle", radius, AutoMovieArchetypeMeasure.difference(stand, depth), [line, handleHeight, depth], [0, 0, 1], 0.3);
  addTube("handle", handlePorts, "lever", radius, handleLength, spindle, [sign, 0, 0], 0.5);
  const handleGripSite: Site = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [AutoMovieArchetypeMeasure.sum([line, AutoMovieArchetypeMeasure.product([sign, 0.5, handleLength])]), handleHeight, stand],
      [0, 0, 1],
      [1, 0, 0],
    ),
    length: handleLength,
    radius,
  });
  handlePorts.handleGrip = AutoMovieArchetypeLocalFrame.port(handleGripSite.frame, "support");
  ports.handleGrip = AutoMovieArchetypePart.ref("handle", "handleGrip");
  sites.handleGrip = AutoMovieArchetypePart.ref("handle", "handleGrip");

  const dialFrame = AutoMovieArchetypeLocalFrame.facing(dialPos, [0, 0, 1], [1, 0, 0]);
  doorPorts.dialMount = AutoMovieArchetypeLocalFrame.port(dialFrame, "support");
  dialPorts.root = AutoMovieArchetypeLocalFrame.port(dialFrame, "base");
  const dialRadius = AutoMovieArchetypeMeasure.product([0.5, dialDiameter]);
  addTube("dial", dialPorts, "knob", dialRadius, dialDepth, [line, dialHeight, depth], [0, 0, 1], 0.5);
  const dialFaceSite: Site = AutoMovieArchetypeContact.round({ frame: dialFrame, radius: dialRadius });
  dialPorts.dialFace = AutoMovieArchetypeLocalFrame.port(dialFaceSite.frame, "support");
  ports.dialFace = AutoMovieArchetypePart.ref("dial", "dialFace");
  sites.dialFace = AutoMovieArchetypePart.ref("dial", "dialFace");

  joins.door = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "doorMount"), AutoMovieArchetypePart.ref("door", "root"), [0, swing]);
  joins.handle = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("door", "handleMount"), AutoMovieArchetypePart.ref("handle", "root"), [0, handleTurn]);
  joins.dial = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("door", "dialMount"), AutoMovieArchetypePart.ref("dial", "root"), "endless");

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  uses.door = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(doorPorts, {}));
  uses.handle = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(handlePorts, { handleGrip: handleGripSite }));
  uses.dial = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(dialPorts, { dialFace: dialFaceSite }));

  const room: Measure = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([2, wall]));
  const shelfIndex = AutoMovieArchetypeMeasure.quantity("{shelf}");
  const over: Measure = AutoMovieArchetypeMeasure.sum([
    wall,
    AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(shelfIndex, asked + 1), room]),
    AutoMovieArchetypeMeasure.product([0.5, shelfThickness]),
  ]);
  const shelfSite: Site = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([0, over, middle], [0, 1, 0], [1, 0, 0]),
    width: inner,
    depth: hollow,
  });

  const safeFixed: Partial<Record<"width" | "height" | "depth" | "clearWidth" | "clearHeight" | "door" | "wall" | "handleInset" | "handleLength", number>> = {};
  if (typeof width === "number") safeFixed.width = width;
  if (typeof height === "number") safeFixed.height = height;
  if (typeof depth === "number") safeFixed.depth = depth;
  if (typeof clearWidth === "number") safeFixed.clearWidth = clearWidth;
  if (typeof clearHeight === "number") safeFixed.clearHeight = clearHeight;
  if (typeof doorThick === "number") safeFixed.door = doorThick;
  if (typeof wall === "number") safeFixed.wall = wall;
  if (typeof handleInset === "number") safeFixed.handleInset = handleInset;
  if (typeof handleLength === "number") safeFixed.handleLength = handleLength;
  const hasFitInputs = Object.keys(safeFixed).length === 9;

  return AutoMovieArchetypePart.assemble({
    ...(hasFitInputs
      ? {
          draw: AutoMovieArchetypeDraw.draw<"width" | "height" | "depth" | "clearWidth" | "clearHeight" | "door" | "wall" | "handleInset" | "handleLength">({
            family: "safe",
            units: {
              width: "m", height: "m", depth: "m", clearWidth: "m", clearHeight: "m",
              door: "m", wall: "m", handleInset: "m", handleLength: "m",
            },
            fixed: safeFixed,
            constraints: [
              AutoMovieArchetypeDraw.constraint({
                terms: { width: 1, clearWidth: -1, wall: -2 },
                minimum: 0,
                reason: "The frame stands before the walls on both sides of the door.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { height: 1, clearHeight: -1, wall: -2 },
                minimum: 0,
                reason: "The frame stands before the bottom and the roof.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { depth: 1, door: -1, wall: -1 },
                minimum: 0,
                reason: "The safe is hollow behind its door.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { clearWidth: 1, handleInset: -1, handleLength: -1 },
                minimum: 0,
                reason: "The handle ends before the hinge.",
              }),
            ],
          }),
        }
      : {}),
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls: {
      door: { joint: "door" },
      handle: { joint: "handle" },
      dial: { joint: "dial" },
      combination: { channel: "combination" },
    },
    rig: {
      channels: [{ id: "combination", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      couplings: [
        {
          type: "sum",
          id: "doorCatch",
          terms: [{ coordinate: { of: "door" }, factor: 1 }],
          range: { least: 0, most: 0 },
          while: [
            { coordinate: { of: "door" }, range: { least: 0, most: 0 } },
            { coordinate: { of: "handle" }, range: { least: 0, most: AutoMovieArchetypeMeasure.product([build?.release ?? 0.9, handleTurn]) } },
          ],
        },
        {
          type: "sum",
          id: "handleCatch",
          terms: [{ coordinate: { of: "handle" }, factor: 1 }],
          range: { least: 0, most: 0 },
          while: [
            { coordinate: { of: "handle" }, range: { least: 0, most: 0 } },
            { coordinate: { of: "combination" }, range: { least: 0, most: 0 } },
          ],
        },
      ],
    },
    groups: [
      {
        count: { name: "shelves", value: asked, least: 0, most: MOST_COPIES, reason: "A safe can be one space." },
        index: "shelf",
        first: 1,
        each: {
          uses: {
            "body-shelf{shelf}": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
              element: {
                ...steel,
                shape: { type: "box", width: inner, height: shelfThickness, depth: hollow },
                weight: { type: "allocated", share: 20 },
              },
              ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
            })),
          },
          childPorts: {
            body: {
              "solid-shelf{shelf}": AutoMovieArchetypeLocalFrame.port(
                AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.difference(over, AutoMovieArchetypeMeasure.product([0.5, shelfThickness])), middle], [0, 0, 0, 1]),
                "support",
              ),
              "shelf{shelf}": AutoMovieArchetypeLocalFrame.port(shelfSite.frame, "support"),
            },
          },
          childSites: {
            body: { "shelf{shelf}": shelfSite },
          },
          joins: {
            "body-shelf{shelf}": AutoMovieArchetypePart.fixed(
              AutoMovieArchetypePart.ref("body", "solid-shelf{shelf}"),
              AutoMovieArchetypePart.ref("body-shelf{shelf}", "origin"),
            ),
          },
          ports: { "shelf{shelf}": AutoMovieArchetypePart.ref("body", "shelf{shelf}") },
          sites: { "shelf{shelf}": AutoMovieArchetypePart.ref("body", "shelf{shelf}") },
        },
      },
    ],
    totalKg: mass ?? 1081 * AutoMovieArchetypeUnits.POUND,
  });
}
