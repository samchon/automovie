import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import type { AutoMovieArchetypeDoor } from "../../../templates/architecture/AutoMovieArchetypeDoor";
import { DOOR_CONSTANTS } from "./DOOR_CONSTANTS";
const { DOOR_BANDS, DOOR_BUILD, DOOR_COLORS, DOOR_SIZES, DOOR_UNITS } = DOOR_CONSTANTS;

type DrawDim = AutoMovieArchetypeDoor.DrawDimension | "leafSpace";
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;

const DRAW_UNITS: Readonly<Record<DrawDim, AutoMovieModelUnit>> = {
  ...DOOR_UNITS,
  deadboltRise: "m",
  deadboltCylinderDiameter: "m",
  deadboltCylinderProjection: "m",
  deadboltThumbturnLength: "m",
  deadboltTurn: "degrees",
  leafSpace: "m",
};

const LEAF_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });
const BOARD_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.05 });
const SPINDLE_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[1, 0], [1, 0.1], [0.94, 0.15], [0.78, 0.17], [0.73, 0.25], [0.73, 0.79], [0.81, 0.86], [0.85, 0.88], [0.85, 1]],
});
const ROSE_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[1, 0], [1, 0.76], [0.97, 0.9], [0.9, 1], [0.77, 1], [0.72, 0.89], [0.7, 1]],
});
const BOLT_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.1 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function solidLeaf(
  shape: Shape,
  material: string,
  color: string,
  share: number,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape,
      material,
      color,
      weight: { type: "allocated", share },
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a framed hinged or sliding door with latch/deadbolt couplings and hand sites. */
export function declareDoorPart(params: AutoMovieArchetypeDoor.IPartParams = {}): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeDoor.Kind = params.kind ?? "hinged";
  const sliding = kind === "sliding";
  const hinge: "left" | "right" = params.hinge ?? "right";
  const hardware: AutoMovieArchetypeDoor.Hardware | undefined = sliding ? undefined : (params.hardware ?? "lever");
  const deadbolt = sliding ? undefined : params.deadbolt;
  const turns = hardware === "lever" || hardware === "knob";
  const kit: keyof typeof DOOR_BANDS = sliding ? "sliding" : hardware!;
  const sign: 1 | -1 = hinge === "right" ? 1 : -1;

  const baseBuild = DOOR_BUILD;
  const build = {
    ...baseBuild,
    ...params.build,
    plate: { ...baseBuild.plate, ...params.build?.plate },
    pull: { ...baseBuild.pull, ...params.build?.pull },
    latchBolt: { ...baseBuild.latchBolt, ...params.build?.latchBolt },
    deadbolt: { ...baseBuild.deadbolt, ...params.build?.deadbolt },
  };
  const colors = { ...DOOR_COLORS, ...params.colors };
  const { jamb: JAMB, bar: BAR, plate, pull, latchBolt, strike } = build;
  const { rose: ROSE_DEPTH, thumbturnDepth: THUMBTURN_DEPTH, ...bolt } = build.deadbolt;

  const width: M = params.width ?? DOOR_SIZES.width[params.nominalWidth ?? "3ft0in"].figures.width;
  const height: M = params.height ?? DOOR_SIZES.height[params.nominalHeight ?? "6ft8in"].figures.height;
  const thickness: M = params.thickness ?? DOOR_SIZES.thickness[params.nominalThickness ?? "1-3/4in"].figures.thickness;
  const backset: M = params.backset ?? (hardware === "plate" ? 0.08 : DOOR_SIZES.backset[params.latchBackset ?? "2-3/4in"].figures.backset);
  const swing: M = params.swing ?? 90;
  const hardwareHeight: M = params.hardwareHeight ?? (0.865 + 1.22) / 2;
  const grip: M = params.grip ?? (hardware === "lever" ? DOOR_SIZES.lever[params.lever ?? "ATH"].figures.grip : 0.055);
  const projection: M = params.projection ?? (hardware === "lever" ? DOOR_SIZES.lever[params.lever ?? "ATH"].figures.projection : 0.06);
  const latchTurn: M = params.latchTurn ?? (hardware === "knob" ? 45 : (45 + 78) / 2);
  const force: M = params.force ?? 22.2;
  const leverMass = DOOR_BANDS.lever.mass;
  const mass: M = params.mass ?? (leverMass !== undefined && "value" in leverMass ? (leverMass as { readonly value: number }).value : 35);

  const halfW: M = mul([0.5, width]);
  const halfH: M = mul([0.5, height]);
  const halfT: M = mul([0.5, thickness]);
  const tall: M = sum([height, JAMB]);
  const grasp: M = hardware === "plate" ? pull.y : hardwareHeight;
  const above: M = deadbolt === undefined ? grasp : sum([grasp, deadbolt.rise]);
  const hingeX: M = mul([sign, halfW]);
  const latchX: M = mul([-sign, halfW]);
  const axisX: M = sum([latchX, mul([sign, backset])]);
  const slidingOpening: M = diff(width, build.rest);

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    head: { frame: place([0, sum([height, mul([0.5, JAMB])]), 0]), accepts: "support" },
    leafJoin: sliding
      ? { frame: place([axisX, grasp, halfT], [sign, 0, 0], [0, 0, 1]), accepts: "support" }
      : { frame: place([hingeX, grasp, halfT], [0, sign, 0], [-sign, 0, 0]), accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    head: AutoMovieArchetypePart.use(
      solidLeaf({ type: "box", width, height: JAMB, depth: build.frame }, "wood", colors.frame, 1, BOARD_DRAWING),
    ),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "head"), AutoMovieArchetypePart.ref("head", "origin")),
  };

  const strikes = [
    ...(turns ? [{ y: grasp, depth: latchBolt.thickness, height: latchBolt.height }] : []),
    ...(deadbolt === undefined ? [] : [{ y: above, depth: bolt.diameter, height: bolt.diameter }]),
  ];
  for (const jamb of ([{ id: "jamb-left", side: "right", xSign: 1 }, { id: "jamb-right", side: "left", xSign: -1 }] as const).filter((j) => !sliding || j.side !== hinge)) {
    const cx: M = mul([jamb.xSign, sum([halfW, mul([0.5, JAMB])])]);
    const isStruck = strikes.length > 0 && jamb.xSign === -sign;
    if (isStruck) {
      const outer = AutoMovieArchetypeOutline.rectangle({ width: build.frame, height: tall, middle: [0, mul([0.5, tall])] });
      const holes = strikes.map((hole) =>
        AutoMovieArchetypeOutline.rectangle({
          width: sum([hole.depth, mul([2, strike])]),
          height: sum([hole.height, mul([2, strike])]),
          middle: [0, hole.y],
        }),
      );
      framePorts[jamb.id] = { frame: place([cx, 0, 0], [0, 1, 0], [0, 0, -1]), accepts: "support" };
      uses[jamb.id] = AutoMovieArchetypePart.use(
        solidLeaf({ type: "extrusion", outer, holes, depth: JAMB }, "wood", colors.frame, 1),
      );
    } else {
      framePorts[jamb.id] = { frame: place([cx, mul([0.5, tall]), 0]), accepts: "support" };
      uses[jamb.id] = AutoMovieArchetypePart.use(
        solidLeaf({ type: "box", width: JAMB, height: tall, depth: build.frame }, "wood", colors.frame, 1, BOARD_DRAWING),
      );
    }
    joins[jamb.id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", jamb.id), AutoMovieArchetypePart.ref(jamb.id, "origin"));
  }
  if (sliding) {
    const pocketDepth: M = diff(diff(mul([0.5, build.frame]), strike), halfT);
    const pocketX: M = mul([sign, sum([halfW, mul([0.5, JAMB])])]);
    for (const [id, out] of [["jamb-pocket-front", 1], ["jamb-pocket-back", -1]] as const) {
      framePorts[id] = {
        frame: place([pocketX, mul([0.5, tall]), mul([out, sum([halfT, strike, mul([0.5, pocketDepth])])])]),
        accepts: "support",
      };
      uses[id] = AutoMovieArchetypePart.use(
        solidLeaf({ type: "box", width: JAMB, height: tall, depth: pocketDepth }, "wood", colors.frame, 1, BOARD_DRAWING),
      );
      joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", id), AutoMovieArchetypePart.ref(id, "origin"));
    }
  }

  const apertureSite = AutoMovieArchetypeContact.opening({
    width: sliding ? slidingOpening : width,
    height,
    depth: build.frame,
    frame: place([sliding ? mul([-sign * 0.5, build.rest]) : 0, 0, 0]),
  });
  framePorts.aperture = { frame: apertureSite.frame, accepts: "support" };
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { aperture: apertureSite }));

  // Build moving leaf sub-assembly in door root frame shifted by leaf join origin
  const leafOriginX: M = sliding ? axisX : hingeX;
  const toLeaf = (x: M, y: M, z: M): P => [diff(x, leafOriginX), diff(y, grasp), diff(z, halfT)];
  const mainReach: M = hardware === "lever" ? sum([grip, BAR]) : hardware === "knob" ? mul([0.5, grip]) : BAR;
  const hardwareReach: M = deadbolt === undefined ? mainReach : AutoMovieArchetypeMeasure.greatest([mainReach, mul([0.5, deadbolt.cylinderDiameter])]);
  const knockWidth: M = diff(width, sum([backset, hardwareReach]));
  const knockCenterX: M = diff(hingeX, mul([sign * 0.5, knockWidth]));
  const knockSite = AutoMovieArchetypeContact.pad({
    width: knockWidth,
    depth: height,
    frame: place(toLeaf(knockCenterX, halfH, halfT), [0, 0, 1], [1, 0, 0]),
  });
  const leafMountPorts: Record<string, IAutoMoviePartPort> = {
    join: {
      frame: sliding ? place([0, 0, 0], [sign, 0, 0], [0, 0, 1]) : place([0, 0, 0], [0, sign, 0], [-sign, 0, 0]),
      accepts: "base",
    },
    leaf: { frame: place(toLeaf(0, halfH, 0)), accepts: "support" },
    knockPanel: { frame: knockSite.frame, accepts: "support" },
  };
  const leafSites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.pad>> = { knockPanel: knockSite };
  const leafExtraSites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = { knockPanel: knockSite };
  const leafUses: Record<string, IAutoMoviePartUse> = {
    leaf: AutoMovieArchetypePart.use(
      solidLeaf({ type: "box", width, height, depth: thickness }, "wood", colors.leaf, 4, LEAF_DRAWING),
    ),
  };
  const leafJoins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    leaf: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "leaf"), AutoMovieArchetypePart.ref("leaf", "origin")),
  };
  const leafExportPorts: Record<string, IAutoMoviePartAssembly["ports"] extends Readonly<Record<string, infer T>> | undefined ? T : never> = {
    join: AutoMovieArchetypePart.ref("mount", "join"),
    knockPanel: AutoMovieArchetypePart.ref("mount", "knockPanel"),
  };
  const leafExportSites: Record<string, IAutoMoviePartAssembly["sites"] extends Readonly<Record<string, infer T>> | undefined ? T : never> = {
    knockPanel: AutoMovieArchetypePart.ref("mount", "knockPanel"),
  };
  const leafControls: Record<string, { readonly joint: string }> = {};
  const leafCouplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [];

  if (!turns) {
    const barZ: M = sum([halfT, pull.clearance, BAR]);
    leafMountPorts["pull-bar"] = { frame: place(toLeaf(axisX, grasp, barZ)), accepts: "support" };
    leafUses["pull-bar"] = AutoMovieArchetypePart.use(
      solidLeaf({ type: "cylinder", radius: BAR, height: pull.length }, "steel", colors.metal, 0.2, BOARD_DRAWING),
    );
    leafJoins["pull-bar"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "pull-bar"), AutoMovieArchetypePart.ref("pull-bar", "origin"));
    const pullSite = AutoMovieArchetypeContact.grip({ length: pull.length, radius: BAR, frame: place(toLeaf(axisX, grasp, barZ), [0, 0, 1], [0, 1, 0]) });
    leafMountPorts.pull = { frame: pullSite.frame, accepts: "support" };
    leafExtraSites.pull = pullSite;
    leafExportPorts.pull = AutoMovieArchetypePart.ref("mount", "pull");
    leafExportSites.pull = AutoMovieArchetypePart.ref("mount", "pull");
    if (sliding) {
      const pushZ: M = mul([-1, barZ]);
      leafMountPorts["push-bar"] = { frame: place(toLeaf(axisX, grasp, pushZ)), accepts: "support" };
      leafUses["push-bar"] = AutoMovieArchetypePart.use(
        solidLeaf({ type: "cylinder", radius: BAR, height: pull.length }, "steel", colors.metal, 0.2, BOARD_DRAWING),
      );
      leafJoins["push-bar"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "push-bar"), AutoMovieArchetypePart.ref("push-bar", "origin"));
      const pushSite = AutoMovieArchetypeContact.grip({ length: pull.length, radius: BAR, frame: place(toLeaf(axisX, grasp, pushZ), [0, 0, -1], [0, 1, 0]) });
      leafMountPorts.push = { frame: pushSite.frame, accepts: "support" };
      leafExtraSites.push = pushSite;
    } else {
      const plateZ: M = mul([-1, sum([halfT, mul([0.5, plate.thickness])])]);
      leafMountPorts["push-plate"] = { frame: place(toLeaf(axisX, plate.y, plateZ)), accepts: "support" };
      leafUses["push-plate"] = AutoMovieArchetypePart.use(
        solidLeaf({ type: "box", width: plate.width, height: plate.height, depth: plate.thickness }, "steel", colors.metal, 0.2, BOARD_DRAWING),
      );
      leafJoins["push-plate"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "push-plate"), AutoMovieArchetypePart.ref("push-plate", "origin"));
      const pushSite = AutoMovieArchetypeContact.pad({
        width: plate.width,
        depth: plate.height,
        frame: place(toLeaf(axisX, plate.y, mul([-1, sum([halfT, plate.thickness])])), [0, 0, -1], [1, 0, 0]),
      });
      leafMountPorts.push = { frame: pushSite.frame, accepts: "support" };
      leafExtraSites.push = pushSite;
    }
    leafExportPorts.push = AutoMovieArchetypePart.ref("mount", "push");
    leafExportSites.push = AutoMovieArchetypePart.ref("mount", "push");
  }

  if (turns) {
    const latchUses: Record<string, IAutoMoviePartUse> = {};
    const latchPorts: Record<string, IAutoMoviePartPort> = {
      spindle: { frame: place([0, 0, 0], [0, 0, -sign], [sign, 0, 0]), accepts: "base" },
    };
    const latchSites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {};
    const latchJoins: Record<string, IAutoMoviePartFixed> = {};
    const spindleZ: M = mul([-sign, halfT]);
    for (const [face, out] of [["pull", 1], ["push", -1]] as const) {
      const stemZ: M = mul([out, sum([halfT, mul([0.5, projection])])]);
      const gripZ: M = mul([out, sum([halfT, projection])]);
      latchPorts[`${face}-stem`] = { frame: place([0, 0, diff(stemZ, spindleZ)], [0, 0, out], [1, 0, 0]), accepts: "support" };
      latchUses[`${face}-stem`] = AutoMovieArchetypePart.use(
        solidLeaf({ type: "cylinder", radius: BAR, height: projection }, "steel", colors.metal, 0.1, SPINDLE_DRAWING),
      );
      latchJoins[`${face}-stem`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", `${face}-stem`), AutoMovieArchetypePart.ref(`${face}-stem`, "origin"));
      if (hardware === "lever") {
        const gripX: M = mul([sign * 0.5, grip]);
        latchPorts[`${face}-grip`] = { frame: place([gripX, 0, diff(gripZ, spindleZ)], [sign, 0, 0], [0, 1, 0]), accepts: "support" };
        latchUses[`${face}-grip`] = AutoMovieArchetypePart.use(
          solidLeaf({ type: "cylinder", radius: BAR, height: grip }, "steel", colors.metal, 0.15),
        );
        latchSites[face] = AutoMovieArchetypeContact.grip({
          length: grip,
          radius: BAR,
          frame: place([gripX, 0, diff(gripZ, spindleZ)], [0, 1, 0], [sign, 0, 0]),
        });
      } else {
        const knobR: M = mul([0.5, grip]);
        latchPorts[`${face}-grip`] = { frame: place([0, 0, diff(gripZ, spindleZ)]), accepts: "support" };
        latchUses[`${face}-grip`] = AutoMovieArchetypePart.use(
          solidLeaf({ type: "sphere", radius: knobR }, "steel", colors.metal, 0.15),
        );
        latchSites[face] = AutoMovieArchetypeContact.round({
          radius: knobR,
          frame: place([0, 0, diff(gripZ, spindleZ)], [0, 0, out], [0, 1, 0]),
        });
      }
      latchPorts[face] = { frame: latchSites[face].frame, accepts: "support" };
      latchJoins[`${face}-grip`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", `${face}-grip`), AutoMovieArchetypePart.ref(`${face}-grip`, "origin"));
    }
    latchUses.mount = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(latchPorts, latchSites));
    const latchPart = AutoMovieArchetypePart.assemble({
      base: "mount",
      uses: latchUses,
      joins: latchJoins,
      ports: {
        spindle: AutoMovieArchetypePart.ref("mount", "spindle"),
        pull: AutoMovieArchetypePart.ref("mount", "pull"),
        push: AutoMovieArchetypePart.ref("mount", "push"),
      },
      sites: {
        pull: AutoMovieArchetypePart.ref("mount", "pull"),
        push: AutoMovieArchetypePart.ref("mount", "push"),
      },
    });
    const boltLeaf = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: latchBolt.throw, height: latchBolt.height, depth: latchBolt.thickness },
        material: "steel",
        color: colors.bolt,
        weight: { type: "allocated", share: 0.08 },
      },
      ports: {
        slide: { frame: place([mul([sign * 0.5, latchBolt.throw]), 0, 0], [sign, 0, 0], [0, 1, 0]), accepts: "base" },
      },
      drawing: BOLT_DRAWING,
    });
    leafMountPorts.latch = { frame: place(toLeaf(axisX, grasp, spindleZ), [0, 0, -sign], [sign, 0, 0]), accepts: "support" };
    leafMountPorts.latchBolt = { frame: place(toLeaf(latchX, grasp, 0), [sign, 0, 0], [0, 1, 0]), accepts: "support" };
    leafUses.latch = AutoMovieArchetypePart.use(latchPart);
    leafUses.latchBolt = AutoMovieArchetypePart.use(boltLeaf);
    leafJoins.latch = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("mount", "latch"), AutoMovieArchetypePart.ref("latch", "spindle"), [0, latchTurn]);
    leafJoins.latchBolt = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("mount", "latchBolt"), AutoMovieArchetypePart.ref("latchBolt", "slide"), [0, latchBolt.throw], { drive: "follower" });
    leafControls.latch = { joint: "latch" };
    leafControls.latchBolt = { joint: "latchBolt" };
    leafExportPorts.pull = AutoMovieArchetypePart.ref("latch", "pull");
    leafExportPorts.push = AutoMovieArchetypePart.ref("latch", "push");
    leafExportSites.pull = AutoMovieArchetypePart.ref("latch", "pull");
    leafExportSites.push = AutoMovieArchetypePart.ref("latch", "push");
    leafCouplings.push(AutoMovieArchetypeCoupling.stroke({ id: "latchBolt", leader: "latch", follower: "latchBolt" }));
  }

  if (deadbolt !== undefined) {
    const cylR: M = mul([0.5, deadbolt.cylinderDiameter]);
    const cylZ: M = sum([halfT, mul([0.5, deadbolt.cylinderProjection])]);
    const cylFaceZ: M = sum([halfT, deadbolt.cylinderProjection]);
    const keyholeSite = AutoMovieArchetypeContact.point({
      frame: place(toLeaf(axisX, above, cylFaceZ), [0, 0, 1], [1, 0, 0]),
    });
    leafMountPorts["deadbolt-cylinder"] = { frame: place(toLeaf(axisX, above, cylZ), [0, 0, 1], [1, 0, 0]), accepts: "support" };
    leafMountPorts["deadbolt-keyway"] = { frame: place(toLeaf(axisX, above, cylFaceZ)), accepts: "support" };
    leafMountPorts["deadbolt-rose"] = { frame: place(toLeaf(axisX, above, mul([-1, sum([halfT, mul([0.5, ROSE_DEPTH])])])), [0, 0, -1], [1, 0, 0]), accepts: "support" };
    leafMountPorts.keyhole = { frame: keyholeSite.frame, accepts: "support" };
    leafExtraSites.keyhole = keyholeSite;
    leafUses["deadbolt-cylinder"] = AutoMovieArchetypePart.use(
      solidLeaf({ type: "cylinder", radius: cylR, height: deadbolt.cylinderProjection }, "steel", colors.bolt, 0.1, ROSE_DRAWING),
    );
    leafUses["deadbolt-keyway"] = AutoMovieArchetypePart.use(
      solidLeaf({ type: "box", width: mul([bolt.keywayWidth, deadbolt.cylinderDiameter]), height: mul([bolt.keywayHeight, deadbolt.cylinderDiameter]), depth: bolt.keywayDepth }, "steel", colors.keyway, 0.02),
    );
    leafUses["deadbolt-rose"] = AutoMovieArchetypePart.use(
      solidLeaf({ type: "cylinder", radius: cylR, height: ROSE_DEPTH }, "steel", colors.bolt, 0.1, ROSE_DRAWING),
    );
    leafJoins["deadbolt-cylinder"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "deadbolt-cylinder"), AutoMovieArchetypePart.ref("deadbolt-cylinder", "origin"));
    leafJoins["deadbolt-keyway"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "deadbolt-keyway"), AutoMovieArchetypePart.ref("deadbolt-keyway", "origin"));
    leafJoins["deadbolt-rose"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "deadbolt-rose"), AutoMovieArchetypePart.ref("deadbolt-rose", "origin"));
    leafExportPorts.keyhole = AutoMovieArchetypePart.ref("mount", "keyhole");
    leafExportSites.keyhole = AutoMovieArchetypePart.ref("mount", "keyhole");

    const thumbZ: M = mul([-1, sum([halfT, ROSE_DEPTH, mul([0.5, THUMBTURN_DEPTH])])]);
    leafMountPorts.deadboltThumbturn = { frame: place(toLeaf(axisX, above, thumbZ), [0, 0, -1], [sign, 0, 0]), accepts: "support" };
    leafMountPorts.deadbolt = { frame: place(toLeaf(latchX, above, 0), [-sign, 0, 0], [0, 1, 0]), accepts: "support" };
    leafUses.deadboltThumbturn = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: deadbolt.thumbturnLength, height: bolt.thumbturnHeight, depth: THUMBTURN_DEPTH },
          material: "steel",
          color: colors.bolt,
          weight: { type: "allocated", share: 0.06 },
        },
        ports: { turn: { frame: place([0, 0, 0], [0, 0, -1], [sign, 0, 0]), accepts: "base" } },
        drawing: AutoMovieArchetypeFinish.eased({ edge: 0.2 }),
      }),
    );
    leafUses.deadbolt = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "cylinder", radius: mul([0.5, bolt.diameter]), height: bolt.throw },
          material: "steel",
          color: colors.bolt,
          weight: { type: "allocated", share: 0.08 },
        },
        ports: {
          slide: {
            frame: place([0, mul([-1, sum([bolt.sunk, mul([0.5, bolt.throw])])]), 0], [-1, 0, 0], [0, 1, 0]),
            accepts: "base",
          },
        },
        drawing: BOLT_DRAWING,
      }),
    );
    leafJoins.deadboltThumbturn = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("mount", "deadboltThumbturn"), AutoMovieArchetypePart.ref("deadboltThumbturn", "turn"), [0, deadbolt.turn]);
    leafJoins.deadbolt = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("mount", "deadbolt"), AutoMovieArchetypePart.ref("deadbolt", "slide"), [0, bolt.throw], { drive: "follower" });
    leafControls.deadboltThumbturn = { joint: "deadboltThumbturn" };
    leafControls.deadbolt = { joint: "deadbolt" };
    leafCouplings.push(AutoMovieArchetypeCoupling.stroke({ id: "deadbolt", leader: "deadboltThumbturn", follower: "deadbolt" }));
  }

  void leafSites;
  leafUses.mount = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(leafMountPorts, leafExtraSites));
  const leafAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: leafUses,
    joins: leafJoins,
    ports: leafExportPorts,
    sites: leafExportSites,
    ...(Object.keys(leafControls).length === 0 ? {} : { controls: leafControls }),
    ...(leafCouplings.length === 0 ? {} : { rig: { couplings: leafCouplings } }),
  });

  const mainJoint = sliding ? "slide" : "hinge";
  uses.leaf = AutoMovieArchetypePart.use(leafAssembly);
  joins[mainJoint] = sliding
    ? AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", "leafJoin"), AutoMovieArchetypePart.ref("leaf", "join"), [0, slidingOpening])
    : AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "leafJoin"), AutoMovieArchetypePart.ref("leaf", "join"), [0, swing]);

  const pullArm: M = hardware === "lever" ? diff(width, sum([backset, mul([0.5, grip])])) : diff(width, backset);
  const rootCouplings: IAutoMovieModelDeclaration.IBind<IAutoMovieRigCoupling, string>[] = [
    ...(turns
      ? [AutoMovieArchetypeCoupling.hold({ id: `${mainJoint}Latch`, held: mainJoint, at: 0, while: [{ by: "latch", from: 0, to: mul([latchBolt.release, latchTurn]) }] })]
      : []),
    ...(deadbolt === undefined
      ? []
      : [AutoMovieArchetypeCoupling.hold({ id: "deadboltCatch", held: mainJoint, at: 0, while: [{ by: "deadboltThumbturn", from: mul([bolt.holds, deadbolt.turn]), to: deadbolt.turn }] })]),
  ];

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, height, thickness, backset, mass, force, swing: sliding ? undefined : swing, hardwareHeight: hardware === "plate" ? undefined : hardwareHeight, grip: turns ? grip : undefined, projection: turns ? projection : undefined, latchTurn: turns ? latchTurn : undefined, deadboltRise: deadbolt?.rise, deadboltCylinderDiameter: deadbolt?.cylinderDiameter, deadboltCylinderProjection: deadbolt?.cylinderProjection, deadboltThumbturnLength: deadbolt?.thumbturnLength, deadboltTurn: deadbolt?.turn })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const limits: Partial<Record<DrawDim, IAutoMovieModelLimit<DrawDim>>> = {
    width: { ...AutoMovieArchetypeDraw.limitPositive("m", "A positive door leaf width exceeding any pocket rest."), ...(sliding ? { minimum: build.rest } : {}) },
    height: AutoMovieArchetypeDraw.limitPositive("m", "A positive door leaf height."),
    thickness: AutoMovieArchetypeDraw.limitRange("m", 0, "leafSpace", "A positive leaf thickness that fits inside the door frame."),
    backset: AutoMovieArchetypeDraw.limitRange("m", 0, "width", "A positive backset inside the leaf width."),
    mass: AutoMovieArchetypeDraw.limitPositive("kg", "A positive mass of the framed door assembly."),
    force: { minimum: 0, maximum: null, unit: "N", source: "A door opens freely or under a positive force." },
    ...(sliding ? {} : { swing: AutoMovieArchetypeDraw.limitAngle(0, 180, "A hinged leaf opens up to 180 degrees.") }),
    ...(hardware === "plate" ? {} : { hardwareHeight: AutoMovieArchetypeDraw.limitRange("m", 0, "height", "Hardware stands inside the leaf height.") }),
    ...(turns
      ? {
          grip: AutoMovieArchetypeDraw.limitPositive("m", "Positive lever length or knob diameter."),
          projection: AutoMovieArchetypeDraw.limitPositive("m", "Positive handle projection off the leaf face."),
          latchTurn: AutoMovieArchetypeDraw.limitAngle(0, 180, "Positive latch spindle travel."),
        }
      : {}),
    ...(deadbolt === undefined
      ? {}
      : {
          deadboltRise: AutoMovieArchetypeDraw.limitRange("m", 0, "height", "Deadbolt stands above hardware inside the leaf."),
          deadboltCylinderDiameter: AutoMovieArchetypeDraw.limitRange("m", 0, "width", "Positive deadbolt cylinder diameter."),
          deadboltCylinderProjection: AutoMovieArchetypeDraw.limitPositive("m", "Positive deadbolt cylinder projection."),
          deadboltThumbturnLength: AutoMovieArchetypeDraw.limitRange("m", 0, "width", "Positive deadbolt thumbturn length."),
          deadboltTurn: AutoMovieArchetypeDraw.limitAngle(0, 360, "Positive deadbolt thumbturn rotation."),
        }),
  };

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<DrawDim>({
      family: "door",
      units: DRAW_UNITS,
      bands: DOOR_BANDS[kit],
      fixed: numeric,
      laws: {
        leafSpace: diff(build.frame, mul([2, strike])),
      },
      limits,
    }),
    uses,
    joins,
    controls: {
      [mainJoint]: { joint: mainJoint },
      ...(turns ? { latch: AutoMovieArchetypePart.ref("leaf", "latch"), latchBolt: AutoMovieArchetypePart.ref("leaf", "latchBolt") } : {}),
      ...(deadbolt === undefined ? {} : { deadboltThumbturn: AutoMovieArchetypePart.ref("leaf", "deadboltThumbturn"), deadbolt: AutoMovieArchetypePart.ref("leaf", "deadbolt") }),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      aperture: AutoMovieArchetypePart.ref("frame", "aperture"),
      pull: AutoMovieArchetypePart.ref("leaf", "pull"),
      push: AutoMovieArchetypePart.ref("leaf", "push"),
      knockPanel: AutoMovieArchetypePart.ref("leaf", "knockPanel"),
      ...(deadbolt === undefined ? {} : { keyhole: AutoMovieArchetypePart.ref("leaf", "keyhole") }),
    },
    sites: {
      aperture: AutoMovieArchetypePart.ref("frame", "aperture"),
      pull: AutoMovieArchetypePart.ref("leaf", "pull"),
      push: AutoMovieArchetypePart.ref("leaf", "push"),
      knockPanel: AutoMovieArchetypePart.ref("leaf", "knockPanel"),
      ...(deadbolt === undefined ? {} : { keyhole: AutoMovieArchetypePart.ref("leaf", "keyhole") }),
    },
    rig: {
      ...(rootCouplings.length > 0 ? { couplings: rootCouplings } : {}),
      coordinates: [{ coordinate: { of: mainJoint }, friction: sliding ? force : mul([force, pullArm]) }],
    },
    totalKg: mass,
  });
}
