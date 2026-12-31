import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeBellFrame } from "../../../templates/architecture/AutoMovieArchetypeBellFrame";
import { BELL_FRAME_CONSTANTS } from "./BELL_FRAME_CONSTANTS";
const { BELL_FRAME_COLORS, BELL_FRAME_FORM, BELL_FRAME_REFERENCE, BELL_FRAME_UNITS } = BELL_FRAME_CONSTANTS;

type Dimension = AutoMovieArchetypeBellFrame.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const cos = AutoMovieArchetypeMeasure.cos;
const BOARD_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.05 });
const TURNED_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.92, 0], [1, 0.08], [1, 0.92], [0.92, 1]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function solidLeaf(shape: Shape, material: string, color: string, share: number, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, material, color, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a swinging civic bell in an open timber frame on a stepped plinth. */
export function declareBellFramePart(params: AutoMovieArchetypeBellFrame.IPartParams = {}): IAutoMoviePartAssembly {
  const r = BELL_FRAME_REFERENCE;
  const form = { ...BELL_FRAME_FORM, ...params.bell };
  const colors = { ...BELL_FRAME_COLORS, ...params.colors };

  const width: M = params.width ?? r.width;
  const depth: M = params.depth ?? r.depth;
  const height: M = params.height ?? r.height;
  const post: M = params.postWidth ?? r.postWidth;
  const roofRise: M = params.roofRise ?? r.roofRise;
  const plinth: M = params.plinthHeight ?? r.plinthHeight;
  const step: M = params.stepDepth ?? r.stepDepth;
  const bellDiameter: M = params.bellDiameter ?? r.bellDiameter;
  const bellHeight: M = params.bellHeight ?? r.bellHeight;
  const wall: M = params.bellWall ?? r.bellWall;
  const bellTravel: M = params.bellTravel ?? r.bellTravel;
  const clapperLength: M = params.clapperLength ?? r.clapperLength;
  const clapperTravel: M = params.clapperTravel ?? r.clapperTravel;
  const eaves: M = params.eaves ?? post;
  const mass: M = params.mass ?? r.mass;

  const eave: M = diff(height, roofRise);
  const postH: M = diff(eave, plinth);
  const inner: M = diff(width, mul([2, post]));
  const overhang: M = sum([mul([0.5, width]), eaves]);
  const mouthR: M = mul([0.5, bellDiameter]);
  const waist: M = mul([form.waist, mouthR]);
  const crownR: M = mul([form.crown, mouthR]);
  const ironR: M = mul([form.iron, mouthR]);
  const flareH: M = mul([form.flareHeight, bellHeight]);
  const lipH: M = mul([form.lipHeight, bellHeight]);
  const shoulderH: M = diff(diff(diff(bellHeight, flareH), lipH), wall);
  const crossMinY: M = diff(eave, post);
  const axleY: M = diff(crossMinY, mul([form.drop, mouthR]));
  const crownTopY: M = diff(crossMinY, mul([sum([form.drop, form.yoke]), mouthR]));
  const crownBotY: M = diff(crownTopY, wall);
  const shoulderBotY: M = diff(crownBotY, shoulderH);
  const flareBotY: M = diff(shoulderBotY, flareH);
  const lipBotY: M = diff(flareBotY, lipH);
  const lipMidY: M = sum([lipBotY, mul([0.5, lipH])]);
  const reach: M = mul([sum([form.hanger, form.iron]), mouthR]);
  const plinthDepth: M = sum([depth, step]);
  const plinthCenterZ: M = mul([0.5, step]);
  const postOffsetX: M = diff(mul([0.5, width]), mul([0.5, post]));
  const postOffsetZ: M = diff(mul([0.5, depth]), mul([0.5, post]));

  const stepSite = AutoMovieArchetypeContact.pad({
    width,
    depth: step,
    frame: place([0, plinth, sum([mul([0.5, depth]), mul([0.5, step])])], [0, 1, 0], [1, 0, 0]),
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    plinth: { frame: place([0, mul([0.5, plinth]), plinthCenterZ]), accepts: "support" },
    crossbeam: { frame: place([0, diff(eave, mul([0.5, post])), 0]), accepts: "support" },
    canopy: { frame: place([0, eave, 0]), accepts: "support" },
    axle: { frame: place([0, axleY, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    bell: { frame: place([0, axleY, 0], [1, 0, 0], [0, 0, 1]), accepts: "support" },
    step: { frame: stepSite.frame, accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    plinth: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height: plinth, depth: plinthDepth }, "concrete", colors.plinth, 4)),
    crossbeam: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: inner, height: post, depth: post }, "wood", colors.timber, 1, BOARD_DRAWING)),
    canopy: AutoMovieArchetypePart.use(
      solidLeaf(
        { type: "extrusion", outer: [{ x: mul([-1, overhang]), y: 0 }, { x: overhang, y: 0 }, { x: 0, y: roofRise }], depth: sum([depth, mul([2, eaves])]) },
        "wood",
        colors.canopy,
        2.5,
      ),
    ),
    axle: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: ironR }, { y: mul([2, reach]), outer: ironR }] }, "steel", colors.iron, 0.4, TURNED_DRAWING)),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    plinth: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "plinth"), AutoMovieArchetypePart.ref("plinth", "origin")),
    crossbeam: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "crossbeam"), AutoMovieArchetypePart.ref("crossbeam", "origin")),
    canopy: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "canopy"), AutoMovieArchetypePart.ref("canopy", "origin")),
    axle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "axle"), AutoMovieArchetypePart.ref("axle", "origin")),
  };
  for (const side of [-1, 1] as const) {
    const px: M = mul([side, postOffsetX]);
    for (const end of [-1, 1] as const) {
      const id = `post-${side}-${end}`;
      framePorts[id] = { frame: place([px, sum([plinth, mul([0.5, postH])]), mul([end, postOffsetZ])]), accepts: "support" };
      uses[id] = AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: post, height: postH, depth: post }, "wood", colors.timber, 1.2, BOARD_DRAWING));
      joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", id), AutoMovieArchetypePart.ref(id, "origin"));
    }
    const sb = `side-beam-${side}`;
    framePorts[sb] = { frame: place([px, diff(eave, mul([0.5, post])), 0]), accepts: "support" };
    uses[sb] = AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: post, height: post, depth: diff(depth, mul([2, post])) }, "wood", colors.timber, 1, BOARD_DRAWING));
    joins[sb] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", sb), AutoMovieArchetypePart.ref(sb, "origin"));
    const hg = `hanger-${side}`;
    framePorts[hg] = { frame: place([mul([side * form.hanger, mouthR]), axleY, 0]), accepts: "support" };
    uses[hg] = AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: ironR }, { y: mul([form.drop, mouthR]), outer: ironR }] }, "steel", colors.iron, 0.2));
    joins[hg] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", hg), AutoMovieArchetypePart.ref(hg, "origin"));
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { step: stepSite }));

  const clapperAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          hinge: { frame: place([0, 0, 0], [1, 0, 0], [0, 0, 1]), accepts: "base" },
          rod: { frame: place([0, mul([-0.5, clapperLength]), 0]), accepts: "support" },
          ball: { frame: place([0, mul([-1, clapperLength]), 0]), accepts: "support" },
        }),
      ),
      rod: AutoMovieArchetypePart.use(solidLeaf({ type: "cylinder", radius: mul([form.rod, mouthR]), height: clapperLength }, "steel", colors.iron, 0.25)),
      ball: AutoMovieArchetypePart.use(solidLeaf({ type: "sphere", radius: mul([form.ball, mouthR]) }, "brass", colors.lip, 0.5)),
    },
    joins: {
      rod: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "rod"), AutoMovieArchetypePart.ref("rod", "origin")),
      ball: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "ball"), AutoMovieArchetypePart.ref("ball", "origin")),
    },
    ports: { hinge: AutoMovieArchetypePart.ref("mount", "hinge") },
  });

  const lipSite = AutoMovieArchetypeContact.pad({
    width: lipH,
    depth: lipH,
    frame: place([0, diff(lipMidY, axleY), mul([form.lip, mouthR])], [0, 0, 1], [1, 0, 0]),
  });
  const bellAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            hinge: { frame: place([0, 0, 0], [1, 0, 0], [0, 0, 1]), accepts: "base" },
            yoke: { frame: place([0, diff(crownTopY, axleY), 0]), accepts: "support" },
            crown: { frame: place([0, diff(diff(crownTopY, mul([0.5, wall])), axleY), 0]), accepts: "support" },
            shoulder: { frame: place([0, diff(shoulderBotY, axleY), 0]), accepts: "support" },
            flare: { frame: place([0, diff(flareBotY, axleY), 0]), accepts: "support" },
            lipSolid: { frame: place([0, diff(lipBotY, axleY), 0]), accepts: "support" },
            clapper: { frame: place([0, diff(crownBotY, axleY), 0], [1, 0, 0], [0, 0, 1]), accepts: "support" },
            lip: { frame: lipSite.frame, accepts: "support" },
          },
          { lip: lipSite },
        ),
      ),
      yoke: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: ironR }, { y: mul([form.yoke, mouthR]), outer: ironR }] }, "steel", colors.iron, 0.3)),
      crown: AutoMovieArchetypePart.use(solidLeaf({ type: "cylinder", radius: crownR, height: wall }, "brass", colors.bell, 0.8, TURNED_DRAWING)),
      shoulder: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: waist, inner: diff(waist, wall) }, { y: shoulderH, outer: crownR, inner: diff(crownR, wall) }] }, "brass", colors.bell, 1.5)),
      flare: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: mouthR, inner: diff(mouthR, wall) }, { y: flareH, outer: waist, inner: diff(waist, wall) }] }, "brass", colors.bell, 1.5)),
      lipSolid: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: mul([form.lip, mouthR]), inner: diff(mouthR, wall) }, { y: lipH, outer: mul([form.lip, mouthR]), inner: diff(mouthR, wall) }] }, "brass", colors.lip, 1.2, TURNED_DRAWING)),
      clapper: AutoMovieArchetypePart.use(clapperAssembly),
    },
    joins: {
      yoke: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "yoke"), AutoMovieArchetypePart.ref("yoke", "origin")),
      crown: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "crown"), AutoMovieArchetypePart.ref("crown", "origin")),
      shoulder: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "shoulder"), AutoMovieArchetypePart.ref("shoulder", "origin")),
      flare: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "flare"), AutoMovieArchetypePart.ref("flare", "origin")),
      lipSolid: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "lipSolid"), AutoMovieArchetypePart.ref("lipSolid", "origin")),
      clapper: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("mount", "clapper"), AutoMovieArchetypePart.ref("clapper", "hinge"), [mul([-1, clapperTravel]), clapperTravel]),
    },
    controls: { clapper: { joint: "clapper" } },
    ports: { hinge: AutoMovieArchetypePart.ref("mount", "hinge"), lip: AutoMovieArchetypePart.ref("mount", "lip") },
    sites: { lip: AutoMovieArchetypePart.ref("mount", "lip") },
  });

  uses.bell = AutoMovieArchetypePart.use(bellAssembly);
  joins.bell = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "bell"), AutoMovieArchetypePart.ref("bell", "hinge"), [mul([-1, bellTravel]), bellTravel]);

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, depth, height, postWidth: post, roofRise, plinthHeight: plinth, stepDepth: step, bellDiameter, bellHeight, bellWall: wall, bellTravel, clapperLength, clapperTravel, eaves, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    { terms: { depth: 1, postWidth: -2 }, minimum: 0, open: "minimum", reason: "The side beams run from post to post." },
    { terms: { bellDiameter: { operator: "*", left: 0.5, right: form.crown }, bellWall: -1 }, minimum: 0, open: "minimum", reason: "The bell is hollow up to its crown." },
    { terms: { bellHeight: { operator: "-", left: { operator: "-", left: 1, right: form.flareHeight }, right: form.lipHeight }, bellWall: -1 }, minimum: 0, open: "minimum", reason: "The bell's shoulder rises over its flare." },
    { terms: { clapperDrop: 1, bellWall: 1, bellHeight: -1 }, minimum: 0, reason: "The struck clapper hangs down to the lip." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "bell frame",
      units: BELL_FRAME_UNITS,
      fixed: numeric,
      laws: {
        clapperDrop: mul([AutoMovieArchetypeMeasure.quantity<Dimension>("clapperLength"), cos(AutoMovieArchetypeMeasure.quantity<Dimension>("clapperTravel"))]),
      },
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "Frame width."),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "Frame depth."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "Roof ridge height."),
        postWidth: AutoMovieArchetypeDraw.limitPositive("m", "Post and beam thickness."),
        roofRise: AutoMovieArchetypeDraw.limitPositive("m", "Gable roof rise."),
        plinthHeight: AutoMovieArchetypeDraw.limitPositive("m", "Plinth height."),
        stepDepth: AutoMovieArchetypeDraw.limitPositive("m", "Front plinth step depth."),
        bellDiameter: AutoMovieArchetypeDraw.limitPositive("m", "Bell mouth diameter."),
        bellHeight: AutoMovieArchetypeDraw.limitPositive("m", "Bell height."),
        bellWall: AutoMovieArchetypeDraw.limitPositive("m", "Bell wall thickness."),
        bellTravel: AutoMovieArchetypeDraw.limitAngle(0, 180, "Bell swing angle."),
        clapperLength: AutoMovieArchetypeDraw.limitPositive("m", "Clapper length."),
        clapperTravel: AutoMovieArchetypeDraw.limitAngle(0, 90, "Clapper swing angle."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Bell frame total mass."),
      },
      constraints,
    }),
    uses,
    joins,
    controls: {
      bell: { joint: "bell" },
      clapper: AutoMovieArchetypePart.ref("bell", "clapper"),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      step: AutoMovieArchetypePart.ref("frame", "step"),
      lip: AutoMovieArchetypePart.ref("bell", "lip"),
    },
    sites: {
      step: AutoMovieArchetypePart.ref("frame", "step"),
      lip: AutoMovieArchetypePart.ref("bell", "lip"),
    },
    totalKg: mass,
  });
}
