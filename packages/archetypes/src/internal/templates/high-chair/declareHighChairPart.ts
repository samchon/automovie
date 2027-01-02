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
import type { AutoMovieArchetypeHighChair } from "../../../templates/furniture/AutoMovieArchetypeHighChair";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
/** Reference masses of the two high-chair forms (wooden plain chair vs moulded tray chair), kg. */
const VARIANT_MASS = { plain: 7, tray: 3.6 } as const;

/** Declare a child's seat on four splayed legs, with a tray over its sides where one is asked. */
export function declareHighChairPart(
  params: AutoMovieArchetypeHighChair.IPartParams = {},
): IAutoMoviePartAssembly {
  const p = params;
  const tray: boolean = p.tray ?? false;
  const width: Measure = p.width ?? 0.56;
  const depth: Measure = p.depth ?? 0.59;
  const height: Measure = p.height ?? 0.9;
  const seatHeight: Measure = p.seatHeight ?? 0.54;
  const seatWidth: Measure = p.seatWidth ?? 0.25;
  const seatDepth: Measure = p.seatDepth ?? 0.22;
  const leg: Measure = p.leg ?? 0.025;
  const shell: Measure = p.shell ?? 0.02;
  const sideHeight: Measure = p.sideHeight ?? 0.18;
  const trayWidth: Measure = p.trayWidth ?? 0.5;
  const trayDepth: Measure = p.trayDepth ?? 0.3;
  const trayThickness: Measure = p.trayThickness ?? 0.015;
  const trayRoom: Measure = p.trayRoom ?? 0.14;
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, leg]);
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, seatWidth]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, seatDepth]);
  const under: Measure = AutoMovieArchetypeMeasure.difference(seatHeight, shell);
  const side: Measure = AutoMovieArchetypeMeasure.sum([seatHeight, sideHeight]);
  const footX: Measure = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, width]), radius);
  const footZ: Measure = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, depth]), radius);
  const headX: Measure = AutoMovieArchetypeMeasure.difference(x, radius);
  const headZ: Measure = AutoMovieArchetypeMeasure.difference(z, radius);
  const lay: Measure = AutoMovieArchetypeMeasure.difference(trayRoom, z);
  const steel = AutoMovieArchetypeMatter.weighed("steel");
  const plastic = AutoMovieArchetypeMatter.weighed("polypropylene");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addBlock = (key: string, low: Point, high: Point, share: number): void => {
    const id = `body-${key}`;
    const drawing = p.drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...plastic,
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

  uses["body-foot"] = AutoMovieArchetypePart.repeat(
    AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...steel, shape: { type: "sphere", radius }, weight: { type: "allocated", share: 0.05 } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    [{ key: "frontLeft" }, { key: "frontRight" }, { key: "rearLeft" }, { key: "rearRight" }],
  );
  const corners = [
    ["frontLeft", 1, 1],
    ["frontRight", -1, 1],
    ["rearLeft", 1, -1],
    ["rearRight", -1, -1],
  ] as const;
  for (const [copy, sx, sz] of corners) {
    const foot: Point = [
      AutoMovieArchetypeMeasure.product([sx, footX]),
      radius,
      AutoMovieArchetypeMeasure.product([sz, footZ]),
    ];
    const head: Point = [
      AutoMovieArchetypeMeasure.product([sx, headX]),
      under,
      AutoMovieArchetypeMeasure.product([sz, headZ]),
    ];
    bodyPorts[`solid-foot-${copy}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(foot, [0, 0, 0, 1]),
      "support",
    );
    joins[`body-foot-${copy}`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-foot-${copy}`),
      AutoMovieArchetypePart.ref("body-foot", "origin", copy),
    );
    const id = `body-leg-${copy}`;
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypeBar.between({
      matter: { ...steel, weight: { type: "allocated", share: 0.7 } },
      from: foot,
      to: head,
      radius,
    }));
    bodyPorts[`solid-leg-${copy}`] = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support");
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-leg-${copy}`),
      AutoMovieArchetypePart.ref(id, "base"),
    );
  }

  addBlock("seat", [AutoMovieArchetypeMeasure.product([-1, x]), under, AutoMovieArchetypeMeasure.product([-1, z])], [x, seatHeight, z], 1);
  addBlock(
    "back",
    [
      AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-1, x]), shell),
      under,
      AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-1, z]), shell),
    ],
    [AutoMovieArchetypeMeasure.sum([x, shell]), height, AutoMovieArchetypeMeasure.product([-1, z])],
    1.4,
  );
  addBlock("sideLeft", [x, under, AutoMovieArchetypeMeasure.product([-1, z])], [AutoMovieArchetypeMeasure.sum([x, shell]), side, z], 0.6);
  addBlock(
    "sideRight",
    [AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-1, x]), shell), under, AutoMovieArchetypeMeasure.product([-1, z])],
    [AutoMovieArchetypeMeasure.product([-1, x]), side, z],
    0.6,
  );
  if (tray) {
    addBlock(
      "tray",
      [AutoMovieArchetypeMeasure.product([-0.5, trayWidth]), side, lay],
      [AutoMovieArchetypeMeasure.product([0.5, trayWidth]), AutoMovieArchetypeMeasure.sum([side, trayThickness]), AutoMovieArchetypeMeasure.sum([lay, trayDepth])],
      1,
    );
  }

  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  };
  addSite("seat", AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.facing([0, seatHeight, z], [0, 1, 0], [1, 0, 0]),
    width: seatWidth,
    depth: seatDepth,
  }));
  if (tray) {
    addSite("top", AutoMovieArchetypeContact.top({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.sum([side, trayThickness]), AutoMovieArchetypeMeasure.sum([lay, AutoMovieArchetypeMeasure.product([0.5, trayDepth])])],
        [0, 1, 0],
        [1, 0, 0],
      ),
      width: trayWidth,
      depth: trayDepth,
    }));
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    totalKg: p.mass ?? (tray ? VARIANT_MASS.tray : VARIANT_MASS.plain),
  });
}
