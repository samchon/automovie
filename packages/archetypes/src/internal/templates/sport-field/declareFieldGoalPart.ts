import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { buildAssembly } from "./buildAssembly";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

type Kind = "footballGoal" | "fieldHockeyGoal" | "iceHockeyGoal" | "lacrosseGoal" | "handballGoal";

interface IPocket {
  readonly base: number;
  readonly crest: number;
  readonly twine: number;
  readonly stay: number;
  readonly pitch: number;
}

const FRAME_SPECS: Readonly<
  Record<Kind, {
    readonly width: number;
    readonly height: number;
    readonly bar: number;
    readonly mass: number;
    readonly section: "round" | "square";
    readonly color: string;
    readonly pocket: IPocket;
  }>
> = {
  footballGoal: {
    width: 7.32, height: 2.44, bar: 0.12, mass: 100, section: "square", color: "#f7f7f7",
    pocket: { base: 2, crest: 0.9, pitch: 0.12, twine: 0.004, stay: 0.02 },
  },
  fieldHockeyGoal: {
    width: 3.66, height: 2.14, bar: 0.05, mass: 50, section: "square", color: "#f7f7f7",
    pocket: { base: 1.2, crest: 0.9, pitch: 0.045, twine: 0.003, stay: 0.02 },
  },
  handballGoal: {
    width: 3, height: 2, bar: 0.08, mass: 30, section: "square", color: "#f7f7f7",
    pocket: { base: 1, crest: 0.8, pitch: 0.1, twine: 0.004, stay: 0.015 },
  },
  iceHockeyGoal: {
    width: 1.83, height: 1.22, bar: 0.05, mass: 30, section: "round", color: "#d53635",
    pocket: { base: 1, crest: 0.5, pitch: 0.04, twine: 0.003, stay: 0.015 },
  },
  lacrosseGoal: {
    width: 1.83, height: 1.83, bar: 0.05, mass: 20, section: "round", color: "#d53635",
    pocket: { base: 2, crest: 0.1, pitch: 0.04, twine: 0.003, stay: 0.015 },
  },
};

function strutShape(from: Point, to: Point, radius: Measure, along: Point = [1, 0, 0]): {
  readonly shape: Bind<IAutoMoviePartLeaf.Shape>;
  readonly frame: Bind<import("@automovie/interface").IAutoMoviePartDeclaredFrame>;
} {
  const dx = AutoMovieArchetypeMeasure.difference(to[0], from[0]);
  const dy = AutoMovieArchetypeMeasure.difference(to[1], from[1]);
  const dz = AutoMovieArchetypeMeasure.difference(to[2], from[2]);
  const len = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.power(dx, 2),
      AutoMovieArchetypeMeasure.power(dy, 2),
      AutoMovieArchetypeMeasure.power(dz, 2),
    ]),
  );
  return {
    shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: len, outer: radius }] },
    frame: AutoMovieArchetypeLocalFrame.facing(from, [dx, dy, dz], along),
  };
}

function stringNet(
  twine: Measure,
  pitch: number,
  corners: readonly [Point, Point, Point, Point],
): Bind<IAutoMoviePartLeaf.Shape> {
  const pt = ([x, y, z]: Point) => ({ x, y, z });
  return {
    type: "pattern",
    rule: {
      type: "strings",
      width: twine,
      depth: twine,
      panel: { sections: [[pt(corners[0]), pt(corners[1])], [pt(corners[2]), pt(corners[3])]] },
      families: [
        { along: { x: 0, y: 1 }, pitch },
        { along: { x: 1, y: 0 }, pitch },
      ],
    },
  };
}

/** Declare a goal frame with optional rear pocket stays, rigid or limp netting, and hem sites. */
export function declareFieldGoalPart(input: {
  readonly kind?: Kind;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly bar?: Measure;
  readonly massKg?: Measure;
  readonly section?: "round" | "square";
  readonly colors?: Readonly<Partial<Record<"frame" | "stay" | "net", string>>>;
  readonly pocket?: Readonly<Partial<IPocket>> | null;
  readonly mesh?: Readonly<Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> & { readonly weight: number }>;
  readonly hemEdges?: boolean;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "footballGoal";
  const spec = FRAME_SPECS[kind];
  const width = input.width ?? spec.width;
  const height = input.height ?? spec.height;
  const bar = input.bar ?? spec.bar;
  const massKg = input.massKg ?? spec.mass;
  const section = input.section ?? spec.section;
  const round = section === "round";
  const frameColor = input.colors?.frame ?? spec.color;
  const stayColor = input.colors?.stay ?? "#d0d4d8";
  const netColor = input.colors?.net ?? "#f2f2f2";
  const pocket = input.pocket === null ? null : { ...spec.pocket, ...input.pocket };

  const halfBar = AutoMovieArchetypeMeasure.product([0.5, bar]);
  const postX = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, width]), halfBar]);
  const negPostX = AutoMovieArchetypeMeasure.product([-1, postX]);
  const crownY = AutoMovieArchetypeMeasure.sum([height, halfBar]);
  const span = AutoMovieArchetypeMeasure.sum([width, AutoMovieArchetypeMeasure.product([2, bar])]);
  const halfH = AutoMovieArchetypeMeasure.product([0.5, height]);

  const parts: Parameters<typeof buildAssembly>[0]["parts"] = round ? {
    leftPost: {
      shape: { type: "tube", stations: [{ y: 0, outer: halfBar }, { y: crownY, outer: halfBar }] },
      at: [postX, 0, 0],
      material: "steel",
      color: frameColor,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.roundGoalPost,
    },
    rightPost: {
      shape: { type: "tube", stations: [{ y: 0, outer: halfBar }, { y: crownY, outer: halfBar }] },
      at: [negPostX, 0, 0],
      material: "steel",
      color: frameColor,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.roundGoalPost,
    },
    crossbar: {
      ...strutShape([negPostX, crownY, 0], [postX, crownY, 0], halfBar, [0, 1, 0]),
      material: "steel",
      color: frameColor,
      weight: { type: "allocated" },
    },
  } : {
    leftPost: {
      shape: { type: "box", width: bar, height, depth: bar },
      at: [postX, halfH, 0],
      material: "steel",
      color: frameColor,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.tubeY,
    },
    rightPost: {
      shape: { type: "box", width: bar, height, depth: bar },
      at: [negPostX, halfH, 0],
      material: "steel",
      color: frameColor,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.tubeY,
    },
    crossbar: {
      shape: { type: "box", width: span, height: bar, depth: bar },
      at: [0, crownY, 0],
      material: "steel",
      color: frameColor,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.tubeX,
    },
  };

  const sites: Record<string, Bind<IAutoMoviePartLeaf.ISurface>> = {
    crossbar: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.turns([0, crownY, 0], []),
      length: span,
      radius: halfBar,
    }),
    leftPost: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([postX, halfH, 0], [0, 0, 1], [0, 1, 0]),
      length: height,
      radius: halfBar,
    }),
    rightPost: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([negPostX, halfH, 0], [0, 0, 1], [0, 1, 0]),
      length: height,
      radius: halfBar,
    }),
    mouth: AutoMovieArchetypeContact.opening({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
      width,
      height,
    }),
  };

  const rig: IAutoMoviePartAssembly["rig"] = {
    symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
      id: "goalPosts",
      across: "x",
      pairs: [["leftPost", "rightPost"]],
    })],
  };

  const mutableParts = parts as Record<string, Parameters<typeof buildAssembly>[0]["parts"][string]>;
  const extraUses: Record<string, IAutoMoviePartUse> = {};
  const extraJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const framePorts: Record<string, IAutoMoviePartPort> = {};

  if (pocket !== null) {
    const { base, crest, twine, stay, pitch } = pocket;
    const mesh = input.mesh;
    const floorZ = AutoMovieArchetypeMeasure.product([-1, base]);
    const crestZ = AutoMovieArchetypeMeasure.product([-1, crest]);
    const midRearZ = AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.sum([base, crest])]);
    const run = AutoMovieArchetypeMeasure.difference(base, crest);
    const slope = AutoMovieArchetypeMeasure.sqrt(
      AutoMovieArchetypeMeasure.sum([
        AutoMovieArchetypeMeasure.power(height, 2),
        AutoMovieArchetypeMeasure.power(run, 2),
      ]),
    );
    const rearTilt = AutoMovieArchetypeMeasure.atan(AutoMovieArchetypeMeasure.ratio(run, height));
    const sideNetShape: Bind<IAutoMoviePartLeaf.Shape> = {
      type: "extrusion",
      outer: [
        { x: 0, y: 0 },
        { x: base, y: 0 },
        { x: crest, y: height },
        { x: 0, y: height },
      ],
      depth: twine,
    };

    for (const [label, side] of [["Left", 1], ["Right", -1]] as const) {
      const px = AutoMovieArchetypeMeasure.product([side, postX]);
      mutableParts[`stayTop${label}`] = {
        ...strutShape([px, height, 0], [px, height, crestZ], stay),
        material: "steel", color: stayColor, weight: { type: "allocated" },
      };
      mutableParts[`stayRear${label}`] = {
        ...strutShape([px, stay, floorZ], [px, height, crestZ], stay),
        material: "steel", color: stayColor, weight: { type: "allocated" },
      };
      mutableParts[`stayFoot${label}`] = {
        ...strutShape([px, stay, 0], [px, stay, floorZ], stay),
        material: "steel", color: stayColor, weight: { type: "allocated" },
      };
    }
    mutableParts.stayCrest = {
      ...strutShape([negPostX, height, crestZ], [postX, height, crestZ], stay, [0, 1, 0]),
      material: "steel", color: stayColor, weight: { type: "allocated" },
    };
    mutableParts.stayFootRear = {
      ...strutShape([negPostX, stay, floorZ], [postX, stay, floorZ], stay, [0, 1, 0]),
      material: "steel", color: stayColor, weight: { type: "allocated" },
    };

    const wantsHems = input.hemEdges === true || mesh !== undefined;
    if (wantsHems) {
      const deep = AutoMovieArchetypeMeasure.product([4, stay]);
      const footY: Measure = mesh === undefined ? AutoMovieArchetypeMeasure.product([0.5, twine]) : 0;
      sites.hemCrossbar = AutoMovieArchetypeContact.face({
        frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 0, 1], [1, 0, 0]),
        width: AutoMovieArchetypeMeasure.product([2, postX]),
        depth: deep,
      });
      sites.hemCrest = AutoMovieArchetypeContact.face({
        frame: AutoMovieArchetypeLocalFrame.facing([0, height, crestZ], [0, 0, 1], [1, 0, 0]),
        width: AutoMovieArchetypeMeasure.product([2, postX]),
        depth: deep,
      });
      sites.hemFoot = AutoMovieArchetypeContact.face({
        frame: AutoMovieArchetypeLocalFrame.facing([0, footY, floorZ], [0, 0, 1], [1, 0, 0]),
        width: AutoMovieArchetypeMeasure.product([2, postX]),
        depth: deep,
      });
      for (const [label, side] of [["Left", 1], ["Right", -1]] as const) {
        const px = AutoMovieArchetypeMeasure.product([side, postX]);
        sites[`hemPost${label}`] = AutoMovieArchetypeContact.face({
          frame: AutoMovieArchetypeLocalFrame.facing([px, halfH, 0], [0, 0, 1], [1, 0, 0]),
          width: deep, depth: height,
        });
        sites[`hemTop${label}`] = AutoMovieArchetypeContact.face({
          frame: AutoMovieArchetypeLocalFrame.facing([px, height, AutoMovieArchetypeMeasure.product([-0.5, crest])], [0, 0, 1], [1, 0, 0]),
          width: deep, depth: crest,
        });
        sites[`hemRear${label}`] = AutoMovieArchetypeContact.face({
          frame: AutoMovieArchetypeLocalFrame.facing([px, halfH, midRearZ], [0, 0, 1], [1, 0, 0]),
          width: deep, depth: slope,
        });
        sites[`hemSide${label}`] = AutoMovieArchetypeContact.face({
          frame: AutoMovieArchetypeLocalFrame.facing([px, footY, AutoMovieArchetypeMeasure.product([-0.5, base])], [0, 0, 1], [1, 0, 0]),
          width: deep, depth: base,
        });
      }
    }

    const cosTilt = AutoMovieArchetypeMeasure.cos(rearTilt);
    const sinTilt = AutoMovieArchetypeMeasure.sin(rearTilt);
    const negHalfH = AutoMovieArchetypeMeasure.product([-1, halfH]);
    const negMidRearZ = AutoMovieArchetypeMeasure.product([-1, midRearZ]);
    const netDefs = [
      {
        name: "netLeft",
        shape: sideNetShape,
        frame: AutoMovieArchetypeLocalFrame.turns([postX, 0, 0], [{ axis: "y", degrees: 90 }]),
        carry: AutoMovieArchetypeLocalFrame.turns([0, 0, negPostX], [{ axis: "y", degrees: -90 }]),
        along: "y" as const,
        undo: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: -90 }]),
        corners: [[postX, 0, 0], [postX, 0, floorZ], [postX, height, 0], [postX, height, crestZ]] as const,
        hems: {
          hemPostLeft: [0, halfH, 0],
          hemTopLeft: [AutoMovieArchetypeMeasure.product([0.5, crest]), height, 0],
          hemRearLeft: [AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([base, crest])]), halfH, 0],
          hemSideLeft: [AutoMovieArchetypeMeasure.product([0.5, base]), 0, 0],
        },
      },
      {
        name: "netRight",
        shape: sideNetShape,
        frame: AutoMovieArchetypeLocalFrame.turns([negPostX, 0, 0], [{ axis: "y", degrees: 90 }]),
        carry: AutoMovieArchetypeLocalFrame.turns([0, 0, postX], [{ axis: "y", degrees: -90 }]),
        along: "y" as const,
        undo: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: -90 }]),
        corners: [[negPostX, 0, 0], [negPostX, 0, floorZ], [negPostX, height, 0], [negPostX, height, crestZ]] as const,
        hems: {
          hemPostRight: [0, halfH, 0],
          hemTopRight: [AutoMovieArchetypeMeasure.product([0.5, crest]), height, 0],
          hemRearRight: [AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([base, crest])]), halfH, 0],
          hemSideRight: [AutoMovieArchetypeMeasure.product([0.5, base]), 0, 0],
        },
      },
      {
        name: "netTop",
        shape: { type: "box", width: AutoMovieArchetypeMeasure.product([2, postX]), height: twine, depth: crest } as Bind<IAutoMoviePartLeaf.Shape>,
        frame: AutoMovieArchetypeLocalFrame.turns([0, height, AutoMovieArchetypeMeasure.product([-0.5, crest])], []),
        carry: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-1, height]), AutoMovieArchetypeMeasure.product([0.5, crest])], []),
        along: "z" as const,
        undo: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
        corners: [[negPostX, height, 0], [postX, height, 0], [negPostX, height, crestZ], [postX, height, crestZ]] as const,
        hems: {
          hemCrossbar: [0, 0, AutoMovieArchetypeMeasure.product([0.5, crest])],
          hemCrest: [0, 0, AutoMovieArchetypeMeasure.product([-0.5, crest])],
          hemTopLeft: [postX, 0, 0],
          hemTopRight: [negPostX, 0, 0],
        },
      },
      {
        name: "netRear",
        shape: { type: "box", width: AutoMovieArchetypeMeasure.product([2, postX]), height: slope, depth: twine } as Bind<IAutoMoviePartLeaf.Shape>,
        frame: AutoMovieArchetypeLocalFrame.turns([0, halfH, midRearZ], [{ axis: "x", degrees: rearTilt }]),
        carry: AutoMovieArchetypeLocalFrame.turns([
          0,
          AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([negHalfH, cosTilt]), AutoMovieArchetypeMeasure.product([midRearZ, sinTilt])]),
          AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([halfH, sinTilt]), AutoMovieArchetypeMeasure.product([negMidRearZ, cosTilt])]),
        ], [{ axis: "x", degrees: AutoMovieArchetypeMeasure.product([-1, rearTilt]) }]),
        along: "y" as const,
        undo: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: AutoMovieArchetypeMeasure.product([-1, rearTilt]) }]),
        corners: [[negPostX, 0, floorZ], [postX, 0, floorZ], [negPostX, height, crestZ], [postX, height, crestZ]] as const,
        hems: {
          hemCrest: [0, AutoMovieArchetypeMeasure.product([0.5, slope]), 0],
          hemFoot: [0, AutoMovieArchetypeMeasure.product([-0.5, slope]), 0],
          hemRearLeft: [postX, 0, 0],
          hemRearRight: [negPostX, 0, 0],
        },
      },
    ];

    if (mesh === undefined) {
      for (const panel of netDefs) {
        mutableParts[panel.name] = {
          shape: panel.shape,
          frame: panel.frame,
          material: "fabric",
          color: netColor,
          opacity: 0,
          weight: { type: "allocated" },
        };
        mutableParts[`${panel.name}Strings`] = {
          shape: stringNet(twine, pitch, panel.corners),
          material: "fabric",
          color: netColor,
          weight: { type: "drawing" },
        };
      }
    } else {
      const clear = AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.ratio(twine, pitch));
      for (const panel of netDefs) {
        const carryName = `${panel.name}Strings`;
        const ports: Record<string, IAutoMoviePartPort> = {
          carry: AutoMovieArchetypeLocalFrame.port(panel.carry, "support"),
        };
        for (const [hem, xyz] of Object.entries(panel.hems) as [string, Point][]) {
          ports[hem] = AutoMovieArchetypeLocalFrame.port(
            AutoMovieArchetypeLocalFrame.turns(xyz, panel.undo.turns),
            "base",
          );
          framePorts[hem] = AutoMovieArchetypeLocalFrame.port(sites[hem]!.frame, "support");
          extraJoins[`${panel.name}/${hem}`] = AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("frame", hem),
            AutoMovieArchetypePart.ref(panel.name, hem),
          );
        }
        extraUses[panel.name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: {
            shape: panel.shape,
            color: netColor,
            material: "fabric",
            weight: { type: "density", kgPerM3: AutoMovieArchetypeMeasure.ratio(mesh.weight, twine) },
          },
          ports,
          yields: {
            type: "sheet",
            along: panel.along,
            fabric: mesh.fabric,
            source: mesh.source,
            open: AutoMovieArchetypeMeasure.product([clear, clear]),
          },
        }));
        extraUses[carryName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: {
            shape: stringNet(twine, pitch, panel.corners),
            color: netColor,
            material: "fabric",
            weight: { type: "drawing" },
          },
          ports: {
            base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" },
          },
        }));
        extraJoins[carryName] = AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref(panel.name, "carry"),
          AutoMovieArchetypePart.ref(carryName, "base"),
        );
      }
    }
  }

  return buildAssembly({
    parts: mutableParts,
    sites,
    ports: framePorts,
    extraUses,
    extraJoins,
    totalKg: massKg,
    rig,
  });
}
