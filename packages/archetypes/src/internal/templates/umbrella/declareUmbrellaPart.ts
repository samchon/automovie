import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeUmbrella } from "../../../templates/props/household/AutoMovieArchetypeUmbrella";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A stick umbrella with a sliding runner and ribs that follow it through the opening stroke. */
export function declareUmbrellaPart(
  params: AutoMovieArchetypeUmbrella.IPartParams,
  models: typeof AutoMovieArchetypeUmbrella.MODELS,
  reference: typeof AutoMovieArchetypeUmbrella.REFERENCE,
  buildInput: typeof AutoMovieArchetypeUmbrella.BUILD,
  colorsInput: typeof AutoMovieArchetypeUmbrella.COLORS,
  units: typeof AutoMovieArchetypeUmbrella.UNITS,
): IAutoMoviePartAssembly {
  const build = { ...buildInput, ...params.build };
  const open: boolean = params.open ?? reference.open;
  const modelName = params.model ?? "classic";
  const row = models[modelName];
  const original: boolean = params.length === undefined && params.canopy === undefined &&
    params.gripDiameter === undefined && params.build === undefined;
  const kg = params.kg ?? (original ? row.mass : undefined);
  const length: M = params.length ?? row.length!;
  const canopy: M = params.canopy ?? row.canopy!;
  const gripDiameter: M = params.gripDiameter ?? reference.gripDiameter;
  const { ribThickness: side, runnerRadius: hub, opening, ribs } = build;
  const run: M = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.product([0.5, canopy]),
    hub,
  );
  const rib: M = AutoMovieArchetypeMeasure.ratio(
    run,
    AutoMovieArchetypeMeasure.sin(opening),
  );
  const crank: M = AutoMovieArchetypeMeasure.product([build.stretcherAt, rib]);
  const rod: M = AutoMovieArchetypeMeasure.product([build.stretcher, rib]);
  const closedDrop: M = AutoMovieArchetypeMeasure.sum([crank, rod]);
  const pinRun: M = AutoMovieArchetypeMeasure.product([build.stretcherAt, run]);
  const pinDrop: M = AutoMovieArchetypeMeasure.product([
    build.stretcherAt,
    AutoMovieArchetypeMeasure.product([rib, AutoMovieArchetypeMeasure.cos(opening)]),
  ]);
  const stretcherDrop: M = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.difference(
      AutoMovieArchetypeMeasure.product([rod, rod]),
      AutoMovieArchetypeMeasure.product([pinRun, pinRun]),
    ),
  );
  const openDrop: M = AutoMovieArchetypeMeasure.sum([pinDrop, stretcherDrop]);
  const stroke: M = AutoMovieArchetypeMeasure.difference(closedDrop, openDrop);
  const notch: M = AutoMovieArchetypeMeasure.difference(length, build.ferrule);
  const gripRadius: M = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const colors = { ...colorsInput, ...params.colors };
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: kg === undefined
      ? { type: "density" as const, kgPerM3: density }
      : { type: "allocated" as const },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const attach = (name: string, leaf: IAutoMoviePartLeaf, at: ReturnType<typeof AutoMovieArchetypeLocalFrame.turns>): void => {
    ports[`${name}Mount`] = { frame: at, accepts: "base" };
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", `${name}Mount`),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  attach("handle", AutoMovieArchetypeTurned.solid({
    matter: matter("plastic", colors.handle, 1200),
    stations: [{ y: 0, radius: gripRadius }, { y: build.handle, radius: gripRadius }],
  }), identity);
  const shaftLength: M = AutoMovieArchetypeMeasure.difference(notch, build.handle);
  attach("shaft", AutoMovieArchetypeTurned.solid({
    matter: matter("steel", colors.metal, 7850),
    stations: [
      { y: 0, radius: build.shaftRadius, bore: AutoMovieArchetypeMeasure.product([0.8, build.shaftRadius]) },
      { y: shaftLength, radius: build.shaftRadius, bore: AutoMovieArchetypeMeasure.product([0.8, build.shaftRadius]) },
    ],
  }), AutoMovieArchetypeLocalFrame.turns([0, build.handle, 0], []));
  attach("cap", AutoMovieArchetypeTurned.solid({
    matter: matter("plastic", colors.metal, 1200),
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.sum([hub, side]) },
      { y: side, radius: AutoMovieArchetypeMeasure.sum([hub, side]) },
    ],
  }), AutoMovieArchetypeLocalFrame.turns([0, notch, 0], []));
  if (build.ferrule > 0) {
    attach("ferrule", AutoMovieArchetypeTurned.solid({
      matter: matter("steel", colors.metal, 7850),
      stations: [
        { y: 0, radius: build.ferruleRadius },
        { y: build.ferrule, radius: build.ferruleRadius },
      ],
    }), AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(length, build.ferrule), 0], []));
  }
  const runnerRest: M = AutoMovieArchetypeMeasure.difference(notch, open ? openDrop : closedDrop);
  const runnerFrame = open
    ? AutoMovieArchetypeLocalFrame.turns([0, runnerRest, 0], [{ axis: "x", degrees: 180 }])
    : AutoMovieArchetypeLocalFrame.turns([0, runnerRest, 0], []);
  ports.runnerMount = { frame: runnerFrame, accepts: "base" };
  uses.runner = AutoMovieArchetypePart.use(AutoMovieArchetypeTurned.solid({
    matter: matter("plastic", colors.metal, 1200),
    stations: [
      { y: 0, radius: hub, bore: build.shaftRadius },
      { y: build.runner, radius: hub, bore: build.shaftRadius },
    ],
  }));
  joins.runner = AutoMovieArchetypePart.slide(
    AutoMovieArchetypePart.ref("root", "runnerMount"),
    AutoMovieArchetypePart.ref("runner", "base"),
    [0, stroke],
  );
  const ribCount = Number.isInteger(ribs) && ribs >= 3 ? ribs : 0;
  for (let i = 0; i < ribCount; ++i) {
    const bearing = (360 / ribs) * i;
    const ribLeaf = AutoMovieArchetypeBar.between({
      matter: matter("aluminium", colors.rib, 2700),
      from: [0, 0, 0],
      to: [AutoMovieArchetypeMeasure.product([-1, rib]), 0, 0],
      radius: AutoMovieArchetypeMeasure.product([0.5, side]),
    });
    const mount = AutoMovieArchetypeLocalFrame.turns(
      [0, notch, hub],
      [
        { axis: "y", degrees: bearing },
        { axis: "z", degrees: 90 },
        ...(open ? [{ axis: "y" as const, degrees: opening }] : []),
      ],
    );
    ports[`ribMount${i}`] = { frame: mount, accepts: "base" };
    uses[`rib${i}`] = AutoMovieArchetypePart.use(ribLeaf);
    joins[`rib${i}`] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", `ribMount${i}`),
      AutoMovieArchetypePart.ref(`rib${i}`, "base"),
      open ? [-opening, 0] : [0, opening],
      { drive: "follower" },
    );
  }
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    runner: { joint: "runner" },
  };
  for (let i = 0; i < ribCount; ++i) controls[`rib${i}`] = { joint: `rib${i}` };
  const ratio: M = AutoMovieArchetypeMeasure.ratio(open ? -opening : opening, stroke);
  const couplings = ribCount === 0
    ? []
    : Array.from({ length: ribCount }, (_, i) =>
        AutoMovieArchetypeCoupling.follow({
          id: `rib${i}Follows`,
          leader: "runner",
          follower: `rib${i}`,
        }, ratio));
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.product([0.5, build.handle]), 0],
      [0, 0, -1],
      [0, 1, 0],
    ),
    length: build.handle,
    radius: gripRadius,
  });
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    grip,
    ...(open
      ? {
          canopy: AutoMovieArchetypeContact.round({
            frame: AutoMovieArchetypeLocalFrame.turns([0, notch, 0], []),
            radius: AutoMovieArchetypeMeasure.product([0.5, canopy]),
          }),
        }
      : {}),
  };
  const root = AutoMovieArchetypePart.frame(ports, sites);
  uses.root = AutoMovieArchetypePart.use(root);
  const draw = AutoMovieArchetypeDraw.draw({
    family: "umbrella",
    units: { ...units, ribs: "" },
    fixed: { ribs },
    choices: {
      model: { value: modelName, options: { classic: {}, exec: {} } },
    },
    limits: {
      ribs: AutoMovieArchetypeDraw.limitCount<"ribs">(3, "Three or more ribs enclose the canopy."),
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    controls,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      grip: AutoMovieArchetypePart.ref("root", "grip"),
      ...(open ? { canopy: AutoMovieArchetypePart.ref("root", "canopy") } : {}),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    ...(couplings.length > 0 ? { rig: { couplings } } : {}),
    draw,
  });
}
