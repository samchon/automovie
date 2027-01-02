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
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeGarmentStorage } from "../../../templates/furniture/AutoMovieArchetypeGarmentStorage";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);

/** Declare a shaped clothes hanger, or a garment rack on two feet. */
import { GARMENT_STORAGE_BUILD } from "./GARMENT_STORAGE_BUILD";

export function declareGarmentStoragePart(
  params: AutoMovieArchetypeGarmentStorage.IPartParams = {},
  defaults: AutoMovieArchetypeGarmentStorage.IHangerBuild = GARMENT_STORAGE_BUILD,
): IAutoMoviePartAssembly {
  return (params.kind ?? "clothesHanger") === "clothesHanger" ? hanger(params, defaults) : rack(params);
}

function hanger(
  p: AutoMovieArchetypeGarmentStorage.IPartParams,
  defaults: AutoMovieArchetypeGarmentStorage.IHangerBuild,
): IAutoMoviePartAssembly {
  const width: Measure = p.width ?? 0.44;
  const height: Measure = p.height ?? 0.23;
  const thickness: Measure = p.thickness ?? 0.014;
  const stock: Measure = p.stock ?? 0.012;
  const shoulderStock: Measure = p.shoulderStock ?? AutoMovieArchetypeMeasure.product([1.7, stock]);
  const hookHeight: Measure = p.hookHeight ?? 0.1;
  const hookWire: Measure = p.hookWire ?? 0.004;
  const hookRadius: Measure = p.hookRadius ?? 0.024;
  const build = { ...defaults, ...p.build };
  const half: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const barY: Measure = AutoMovieArchetypeMeasure.product([0.5, stock]);
  const wire: Measure = AutoMovieArchetypeMeasure.product([0.5, hookWire]);
  const joint: Measure = AutoMovieArchetypeMeasure.difference(height, hookHeight);
  const curl: Measure = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(height, hookRadius), wire);
  const drop: Measure = AutoMovieArchetypeMeasure.difference(joint, barY);
  const beech = AutoMovieArchetypeMatter.weighed("beech");
  const steel = AutoMovieArchetypeMatter.weighed("steel");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addLeaf = (key: string, leaf: IAutoMoviePartLeaf, at: Point, out?: readonly [number, number, number]): void => {
    const id = `body-${key}`;
    uses[id] = AutoMovieArchetypePart.use(leaf);
    bodyPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      out === undefined
        ? AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1])
        : AutoMovieArchetypeLocalFrame.facing(
            at,
            out,
            out[0] !== 0 && out[1] === 0 && out[2] === 0 ? [0, 1, 0] : [1, 0, 0],
          ),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-${key}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  addLeaf(
    "trouserBar",
    AutoMovieArchetypePart.leaf({
      element: {
        ...beech,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: barY, inner: 0 },
            { y: AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, stock])), outer: barY, inner: 0 },
          ],
        },
        weight: { type: "allocated", share: 0.03 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }),
    [AutoMovieArchetypeMeasure.difference(stock, half), barY, 0],
    [1, 0, 0],
  );
  uses["body-neck"] = AutoMovieArchetypePart.use(AutoMovieArchetypeBar.between({
    matter: { ...steel, weight: { type: "allocated", share: 0.004 } },
    from: [0, joint, 0],
    to: [hookRadius, curl, 0],
    radius: wire,
  }));
  bodyPorts["solid-neck"] = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support");
  joins["body-neck"] = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("body", "solid-neck"),
    AutoMovieArchetypePart.ref("body-neck", "base"),
  );
  addLeaf(
    "curl",
    AutoMovieArchetypePart.leaf({
      element: {
        ...steel,
        shape: {
          type: "ring",
          profile: [{ center: { x: hookRadius, y: 0 }, radii: { x: wire, y: wire }, from: 0, to: 360, segments: 8 }],
          arc: { from: 0, to: 180 },
        },
        weight: { type: "allocated", share: 0.004 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }),
    [0, curl, 0],
    [0, 0, -1],
  );

  const place = (sign: 1 | -1, out: Measure, fall: Measure): Point => [
    AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.product([out, half])]),
    AutoMovieArchetypeMeasure.difference(joint, AutoMovieArchetypeMeasure.product([fall, drop])),
    0,
  ];
  const tall = (share: AutoMovieArchetypeGarmentStorage.IArmSection): Measure =>
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([share.joint, shoulderStock]),
      AutoMovieArchetypeMeasure.product([share.tip, stock]),
    ]);
  for (let index = 1; index < build.arm.length; index++) {
    const inner = build.arm[index - 1]!;
    const outer = build.arm[index]!;
    const deep: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([tall(inner), tall(outer)])]);
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const from = place(sign, outer.out, outer.fall);
      const to = place(sign, inner.out, inner.fall);
      const id = `body-${side}Arm${index - 1}`;
      uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypeBar.bent({
        matter: { ...beech, weight: { type: "allocated", share: 0.01 } },
        points: [from, to],
        section: { width: deep, thickness, across: [0, 0, 1] },
      }));
      bodyPorts[`solid-${side}Arm${index - 1}`] = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support");
      joins[id] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", `solid-${side}Arm${index - 1}`),
        AutoMovieArchetypePart.ref(id, "base"),
      );
    }
  }

  const support = build.support;
  const inner = build.arm[support] ?? build.arm[0]!;
  const outer = build.arm[support + 1] ?? build.arm[1]!;
  const armRun: Measure = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(outer.out, inner.out), half]);
  const armFall: Measure = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(outer.fall, inner.fall), drop]);
  const armLen: Measure = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([armRun, armRun]),
      AutoMovieArchetypeMeasure.product([armFall, armFall]),
    ]),
  );
  const armSin: Measure = AutoMovieArchetypeMeasure.ratio(armFall, armLen);
  const armCos: Measure = AutoMovieArchetypeMeasure.ratio(armRun, armLen);
  const halfDeep: Measure = AutoMovieArchetypeMeasure.product([
    0.25,
    AutoMovieArchetypeMeasure.sum([tall(inner), tall(outer)]),
  ]);
  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  };
  addSite("hook", AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([curl, hookRadius]), wire), 0],
      [0, -1, 0],
      [1, 0, 0],
    ),
    width: hookWire,
    depth: hookWire,
  }));
  addSite("trouserBar", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, barY, 0], [0, 1, 0], [1, 0, 0]),
    length: AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([4, stock])),
    radius: barY,
  }));
  const shoulderAt = (sign: 1 | -1): Point => {
    const mid = place(
      sign,
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([inner.out, outer.out])]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([inner.fall, outer.fall])]),
    );
    return [
      AutoMovieArchetypeMeasure.sum([mid[0], AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.product([halfDeep, armSin])])]),
      AutoMovieArchetypeMeasure.sum([mid[1], AutoMovieArchetypeMeasure.product([halfDeep, armCos])]),
      0,
    ];
  };
  addSite("leftShoulder", AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing(shoulderAt(1), [armSin, armCos, 0], [armCos, AutoMovieArchetypeMeasure.product([-1, armSin]), 0]),
    width: armLen,
    depth: thickness,
  }));
  addSite("rightShoulder", AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing(shoulderAt(-1), [AutoMovieArchetypeMeasure.product([-1, armSin]), armCos, 0], [armCos, armSin, 0]),
    width: armLen,
    depth: thickness,
  }));

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    totalKg: p.mass ?? 0.13,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "mirror",
        across: "x",
        pairs: [["leftShoulder", "rightShoulder"]],
      })],
    },
  });
}

function rack(p: AutoMovieArchetypeGarmentStorage.IPartParams): IAutoMoviePartAssembly {
  const width: Measure = p.width ?? 1.2;
  const height: Measure = p.height ?? 1.6;
  const depth: Measure = p.depth ?? 0.5;
  const postDiameter: Measure = p.postDiameter ?? 0.032;
  const railDiameter: Measure = p.railDiameter ?? 0.025;
  const lowerRailHeight: Measure = p.lowerRailHeight ?? 0.15;
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, postDiameter]);
  const bar: Measure = AutoMovieArchetypeMeasure.product([0.5, railDiameter]);
  const x: Measure = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, width]), radius);
  const top: Measure = AutoMovieArchetypeMeasure.difference(height, radius);
  const steel = AutoMovieArchetypeMatter.weighed("steel");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addRepeated = (
    key: string,
    leaf: IAutoMoviePartLeaf,
    copies: readonly { readonly key: string; readonly at: Point; readonly out?: readonly [number, number, number] }[],
  ): void => {
    const id = `body-${key}`;
    uses[id] = AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(leaf), copies.map((copy) => ({ key: copy.key })));
    for (const copy of copies) {
      bodyPorts[`solid-${key}-${copy.key}`] = AutoMovieArchetypeLocalFrame.port(
        copy.out === undefined
          ? AutoMovieArchetypeLocalFrame.quaternion(copy.at, [0, 0, 0, 1])
          : AutoMovieArchetypeLocalFrame.facing(copy.at, copy.out, [0, 1, 0]),
        "support",
      );
      joins[`${id}-${copy.key}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", `solid-${key}-${copy.key}`),
        AutoMovieArchetypePart.ref(id, "origin", copy.key),
      );
    }
  };
  addRepeated(
    "post",
    AutoMovieArchetypePart.leaf({
      element: {
        ...steel,
        shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: height, outer: radius, inner: 0 }] },
        weight: { type: "allocated", share: 1.2 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }),
    [
      { key: "left", at: [x, 0, 0] },
      { key: "right", at: [AutoMovieArchetypeMeasure.product([-1, x]), 0, 0] },
    ],
  );
  addRepeated(
    "foot",
    AutoMovieArchetypePart.leaf({
      element: {
        ...steel,
        shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: depth, outer: radius, inner: 0 }] },
        weight: { type: "allocated", share: 0.5 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }),
    [
      { key: "left", at: [x, radius, AutoMovieArchetypeMeasure.product([-0.5, depth])], out: [0, 0, 1] },
      { key: "right", at: [AutoMovieArchetypeMeasure.product([-1, x]), radius, AutoMovieArchetypeMeasure.product([-0.5, depth])], out: [0, 0, 1] },
    ],
  );
  const addRail = (key: string, y: Measure): void => {
    const id = `body-${key}`;
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...steel,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: bar, inner: 0 },
            { y: AutoMovieArchetypeMeasure.product([2, x]), outer: bar, inner: 0 },
          ],
        },
        weight: { type: "allocated", share: 0.8 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    bodyPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, x]), y, 0], [1, 0, 0], [0, 1, 0]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-${key}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };
  addRail("rail", top);
  addRail("lowerRail", lowerRailHeight);

  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  };
  addSite("rail", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, top, 0], [0, 1, 0], [1, 0, 0]),
    length: AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, postDiameter])),
    radius: bar,
  }));
  addSite("leftPost", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([x, AutoMovieArchetypeMeasure.product([0.5, height]), 0], [0, 0, 1], [0, 1, 0]),
    length: AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([2, postDiameter])),
    radius,
  }));
  addSite("rightPost", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [AutoMovieArchetypeMeasure.product([-1, x]), AutoMovieArchetypeMeasure.product([0.5, height]), 0],
      [0, 0, 1],
      [0, 1, 0],
    ),
    length: AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([2, postDiameter])),
    radius,
  }));

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    totalKg: p.mass ?? 5,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "mirror",
        across: "x",
        pairs: [["leftPost", "rightPost"]],
      })],
    },
  });
}
