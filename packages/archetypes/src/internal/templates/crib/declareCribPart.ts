import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeCrib } from "../../../templates/furniture/AutoMovieArchetypeCrib";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const INCH = 0.0254;

/** Declare a mattress on its support inside four slatted sides between corner posts. */
import { CRIB_BUILD } from "./CRIB_BUILD";

export function declareCribPart(
  params: AutoMovieArchetypeCrib.IPartParams = {},
  build: typeof CRIB_BUILD = CRIB_BUILD,
): IAutoMoviePartAssembly {
  const { sideSlats = 17, endSlats = 9, mass = 25, squeeze, drawings, ...stated } = params;
  const width: Measure = stated.width ?? 28 * INCH;
  const length: Measure = stated.length ?? 52.375 * INCH;
  const height: Measure = stated.height ?? 35 * INCH;
  const rail: Measure = stated.rail ?? 26 * INCH;
  const thickness: Measure = stated.thickness ?? 6 * INCH;
  const { bar, post, deck, slat, gripInset } = build;
  const support: Measure = AutoMovieArchetypeMeasure.difference(height, rail);
  const under: Measure = AutoMovieArchetypeMeasure.difference(support, deck);
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const sideX: Measure = AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([0.5, bar])]);
  const endZ: Measure = AutoMovieArchetypeMeasure.sum([z, AutoMovieArchetypeMeasure.product([0.5, bar])]);
  const crown: Measure = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, bar]));
  const beech = AutoMovieArchetypeMatter.weighed("beech");
  const foam = AutoMovieArchetypeMatter.weighed("polyurethaneFoam");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addBlock = (
    key: string,
    matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>,
    low: Point,
    high: Point,
    share: number,
    yields?: IAutoMoviePartLeaf["yields"],
  ): void => {
    const id = `body-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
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
      ...(yields === undefined ? {} : { yields }),
    }));
    bodyPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-${key}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  const addRepeated = (
    key: string,
    leaf: IAutoMoviePartLeaf,
    copies: readonly { readonly key: string; readonly at: Point; readonly out?: readonly [number, number, number] }[],
  ): void => {
    const id = `body-${key}`;
    uses[id] = AutoMovieArchetypePart.repeat(
      AutoMovieArchetypePart.use(leaf),
      copies.map((copy) => ({ key: copy.key })),
    );
    for (const copy of copies) {
      const mount = `solid-${key}-${copy.key}`;
      bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(
        copy.out === undefined
          ? AutoMovieArchetypeLocalFrame.quaternion(copy.at, [0, 0, 0, 1])
          : AutoMovieArchetypeLocalFrame.facing(copy.at, copy.out, copy.out[0] !== 0 ? [0, 0, 1] : [1, 0, 0]),
        "support",
      );
      joins[`${id}-${copy.key}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", mount),
        AutoMovieArchetypePart.ref(id, "origin", copy.key),
      );
    }
  };

  addBlock("support", beech, [AutoMovieArchetypeMeasure.product([-1, x]), under, AutoMovieArchetypeMeasure.product([-1, z])], [x, support, z], 6);
  addBlock("mattress", foam, [AutoMovieArchetypeMeasure.product([-1, x]), support, AutoMovieArchetypeMeasure.product([-1, z])], [x, AutoMovieArchetypeMeasure.sum([support, thickness]), z], 4, squeeze);

  const postX: Measure = AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([0.5, post])]);
  const postZ: Measure = AutoMovieArchetypeMeasure.sum([z, AutoMovieArchetypeMeasure.product([0.5, post])]);
  addRepeated(
    "post",
    AutoMovieArchetypePart.leaf({
      element: { ...beech, shape: { type: "box", width: post, height, depth: post }, weight: { type: "allocated", share: 1.2 } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawings?.["body-post"] === undefined ? {} : { drawing: drawings["body-post"] }),
    }),
    [
      { key: "frontLeft", at: [postX, AutoMovieArchetypeMeasure.product([0.5, height]), postZ] },
      { key: "frontRight", at: [AutoMovieArchetypeMeasure.product([-1, postX]), AutoMovieArchetypeMeasure.product([0.5, height]), postZ] },
      { key: "rearLeft", at: [postX, AutoMovieArchetypeMeasure.product([0.5, height]), AutoMovieArchetypeMeasure.product([-1, postZ])] },
      { key: "rearRight", at: [AutoMovieArchetypeMeasure.product([-1, postX]), AutoMovieArchetypeMeasure.product([0.5, height]), AutoMovieArchetypeMeasure.product([-1, postZ])] },
    ],
  );
  addRepeated(
    "railSide",
    AutoMovieArchetypePart.leaf({
      element: {
        ...beech,
        shape: { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, bar]), inner: 0 }, { y: length, outer: AutoMovieArchetypeMeasure.product([0.5, bar]), inner: 0 }] },
        weight: { type: "allocated", share: 0.5 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }),
    [
      { key: "left", at: [sideX, crown, AutoMovieArchetypeMeasure.product([-1, z])], out: [0, 0, 1] },
      { key: "right", at: [AutoMovieArchetypeMeasure.product([-1, sideX]), crown, AutoMovieArchetypeMeasure.product([-1, z])], out: [0, 0, 1] },
    ],
  );
  addRepeated(
    "railEnd",
    AutoMovieArchetypePart.leaf({
      element: {
        ...beech,
        shape: { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, bar]), inner: 0 }, { y: width, outer: AutoMovieArchetypeMeasure.product([0.5, bar]), inner: 0 }] },
        weight: { type: "allocated", share: 0.3 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }),
    [
      { key: "front", at: [AutoMovieArchetypeMeasure.product([-1, x]), crown, endZ], out: [1, 0, 0] },
      { key: "rear", at: [AutoMovieArchetypeMeasure.product([-1, x]), crown, AutoMovieArchetypeMeasure.product([-1, endZ])], out: [1, 0, 0] },
    ],
  );
  addRepeated(
    "baseSide",
    AutoMovieArchetypePart.leaf({
      element: { ...beech, shape: { type: "box", width: bar, height: deck, depth: length }, weight: { type: "allocated", share: 0.6 } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }),
    [
      { key: "left", at: [sideX, AutoMovieArchetypeMeasure.difference(support, AutoMovieArchetypeMeasure.product([0.5, deck])), 0] },
      { key: "right", at: [AutoMovieArchetypeMeasure.product([-1, sideX]), AutoMovieArchetypeMeasure.difference(support, AutoMovieArchetypeMeasure.product([0.5, deck])), 0] },
    ],
  );
  addRepeated(
    "baseEnd",
    AutoMovieArchetypePart.leaf({
      element: { ...beech, shape: { type: "box", width, height: deck, depth: bar }, weight: { type: "allocated", share: 0.3 } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }),
    [
      { key: "front", at: [0, AutoMovieArchetypeMeasure.difference(support, AutoMovieArchetypeMeasure.product([0.5, deck])), endZ] },
      { key: "rear", at: [0, AutoMovieArchetypeMeasure.difference(support, AutoMovieArchetypeMeasure.product([0.5, deck])), AutoMovieArchetypeMeasure.product([-1, endZ])] },
    ],
  );

  const slatRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, slat]);
  const slatLength: Measure = AutoMovieArchetypeMeasure.difference(rail, bar);
  const slatLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...beech,
      shape: { type: "tube", stations: [{ y: 0, outer: slatRadius, inner: 0 }, { y: slatLength, outer: slatRadius, inner: 0 }] },
      weight: { type: "allocated", share: 0.16 },
    },
    ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
  });
  const addSlats = (name: string, span: Measure, count: number, along: "x" | "z", at: Point): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
      member: { ...slatLeaf, ...(drawings?.[`body-${name}`] === undefined ? {} : { drawing: drawings[`body-${name}`] }) },
      course: {
        shape: { type: "line", along, align: "min", length: span, space: "around" },
        count,
        first: 0,
      },

    }));
    bodyPorts[`${name}Mount`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1]),
      "support",
    );
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `${name}Mount`),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  addSlats("leftSlats", length, sideSlats, "z", [sideX, support, AutoMovieArchetypeMeasure.product([-1, z])]);
  addSlats("rightSlats", length, sideSlats, "z", [AutoMovieArchetypeMeasure.product([-1, sideX]), support, AutoMovieArchetypeMeasure.product([-1, z])]);
  addSlats("frontSlats", width, endSlats, "x", [AutoMovieArchetypeMeasure.product([-1, x]), support, endZ]);
  addSlats("rearSlats", width, endSlats, "x", [AutoMovieArchetypeMeasure.product([-1, x]), support, AutoMovieArchetypeMeasure.product([-1, endZ])]);

  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  };
  addSite("top", AutoMovieArchetypeContact.top({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([support, thickness]), 0], [0, 1, 0], [1, 0, 0]),
    width,
    depth: length,
  }));
  addSite("leftRailGrip", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([sideX, crown, 0], [1, 0, 0], [0, 0, 1]),
    length,
    radius: AutoMovieArchetypeMeasure.product([0.5, bar]),
  }));
  addSite("rightRailGrip", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, sideX]), crown, 0], [-1, 0, 0], [0, 0, 1]),
    length,
    radius: AutoMovieArchetypeMeasure.product([0.5, bar]),
  }));
  const gripZ: Measure = AutoMovieArchetypeMeasure.difference(z, gripInset);
  const gripY: Measure = AutoMovieArchetypeMeasure.difference(support, AutoMovieArchetypeMeasure.product([0.5, deck]));
  const gripLen: Measure = AutoMovieArchetypeMeasure.product([2, gripInset]);
  for (const [name, side, end] of [
    ["frontLeftGrip", 1, 1],
    ["frontRightGrip", -1, 1],
    ["rearLeftGrip", 1, -1],
    ["rearRightGrip", -1, -1],
  ] as const) {
    addSite(name, AutoMovieArchetypeContact.ledge({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [AutoMovieArchetypeMeasure.product([side, sideX]), gripY, AutoMovieArchetypeMeasure.product([end, gripZ])],
        [0, -1, 0],
        [0, 0, 1],
      ),
      length: gripLen,
      thickness: deck,
    }));
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    totalKg: mass,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "mirror",
        across: "x",
        pairs: [
          ["leftRailGrip", "rightRailGrip"],
          ["frontLeftGrip", "frontRightGrip"],
          ["rearLeftGrip", "rearRightGrip"],
        ],
      })],
    },
  });
}
