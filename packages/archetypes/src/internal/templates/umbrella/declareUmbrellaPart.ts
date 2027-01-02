import { UMBRELLA_MODELS } from "./UMBRELLA_MODELS";
import { UMBRELLA_REFERENCE } from "./UMBRELLA_REFERENCE";
import { UMBRELLA_BUILD } from "./UMBRELLA_BUILD";
import { UMBRELLA_COLORS } from "./UMBRELLA_COLORS";
import { UMBRELLA_UNITS } from "./UMBRELLA_UNITS";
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

/** A stick umbrella with a sliding runner, articulated stretchers, canopy gores and coupled ribs. */
export function declareUmbrellaPart(
  params: AutoMovieArchetypeUmbrella.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeUmbrella.MODELS = UMBRELLA_MODELS;
  const reference: typeof AutoMovieArchetypeUmbrella.REFERENCE = UMBRELLA_REFERENCE;
  const buildInput: typeof AutoMovieArchetypeUmbrella.BUILD = UMBRELLA_BUILD;
  const colorsInput: typeof AutoMovieArchetypeUmbrella.COLORS = UMBRELLA_COLORS;
  const units: typeof AutoMovieArchetypeUmbrella.UNITS = UMBRELLA_UNITS;
  const build = { ...buildInput, ...params.build };
  const open: boolean = params.open ?? reference.open;
  const modelName = params.model ?? "classic";
  const row = models[modelName];
  const original: boolean =
    params.length === undefined &&
    params.canopy === undefined &&
    params.gripDiameter === undefined &&
    params.build === undefined;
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
  const stretcherAngle: M = AutoMovieArchetypeMeasure.acos(
    AutoMovieArchetypeMeasure.ratio(stretcherDrop, rod),
  );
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
  const attach = (
    name: string,
    leaf: IAutoMoviePartLeaf,
    at: ReturnType<typeof AutoMovieArchetypeLocalFrame.turns>,
  ): void => {
    ports[`${name}Mount`] = { frame: at, accepts: "support" };
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", `${name}Mount`),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  attach(
    "handle",
    AutoMovieArchetypeTurned.solid({
      matter: matter("plastic", colors.handle, 1200),
      stations: [{ y: 0, radius: gripRadius }, { y: build.handle, radius: gripRadius }],
    }),
    identity,
  );
  const shaftLength: M = AutoMovieArchetypeMeasure.difference(notch, build.handle);
  attach(
    "shaft",
    AutoMovieArchetypeTurned.solid({
      matter: matter("steel", colors.metal, 7850),
      stations: [
        { y: 0, radius: build.shaftRadius, bore: AutoMovieArchetypeMeasure.product([0.8, build.shaftRadius]) },
        { y: shaftLength, radius: build.shaftRadius, bore: AutoMovieArchetypeMeasure.product([0.8, build.shaftRadius]) },
      ],
    }),
    AutoMovieArchetypeLocalFrame.turns([0, build.handle, 0], []),
  );
  attach(
    "cap",
    AutoMovieArchetypeTurned.solid({
      matter: matter("plastic", colors.metal, 1200),
      stations: [
        { y: 0, radius: AutoMovieArchetypeMeasure.sum([hub, side]) },
        { y: side, radius: AutoMovieArchetypeMeasure.sum([hub, side]) },
      ],
    }),
    AutoMovieArchetypeLocalFrame.turns([0, notch, 0], []),
  );
  if (build.ferrule > 0) {
    attach(
      "ferrule",
      AutoMovieArchetypeTurned.solid({
        matter: matter("steel", colors.metal, 7850),
        stations: [
          { y: 0, radius: build.ferruleRadius },
          { y: build.ferrule, radius: build.ferruleRadius },
        ],
      }),
      AutoMovieArchetypeLocalFrame.turns(
        [0, AutoMovieArchetypeMeasure.difference(length, build.ferrule), 0],
        [],
      ),
    );
  }
  // Reserve the root and runner, then a rib, a stretcher and each open canopy gore.
  const perRib: number = open ? 3 : 2;
  const availableRibUses: number = 0xffff_ffff - Object.keys(uses).length - 2;
  const mostRibs: number = (availableRibUses - (availableRibUses % perRib)) / perRib;
  const ribCount = Number.isInteger(ribs) && ribs >= 3 && ribs <= mostRibs ? ribs : 0;
  const runnerRest: M = AutoMovieArchetypeMeasure.difference(notch, open ? openDrop : closedDrop);
  const runnerFrame = open
    ? AutoMovieArchetypeLocalFrame.turns([0, runnerRest, 0], [{ axis: "x", degrees: 180 }])
    : AutoMovieArchetypeLocalFrame.turns([0, runnerRest, 0], []);
  ports.runnerMount = { frame: runnerFrame, accepts: "support" };
  const runnerSolid = AutoMovieArchetypeTurned.solid({
    grips: { runner: { at: AutoMovieArchetypeMeasure.product([0.5, build.runner]), length: build.runner, radius: hub } },
    matter: matter("plastic", colors.metal, 1200),
    stations: [
      { y: 0, radius: hub, bore: build.shaftRadius },
      { y: build.runner, radius: hub, bore: build.shaftRadius },
    ],
  });
  // Runner carries stretcher pivot ports so stretchers translate and pivot with the runner.
  const runnerPorts: Record<string, IAutoMoviePartPort> = {
    ...runnerSolid.ports,
  };
  const ribLeaf = AutoMovieArchetypeBar.between({
    matter: matter("aluminium", colors.rib, 2700),
    from: [0, 0, 0],
    to: [AutoMovieArchetypeMeasure.product([-1, rib]), 0, 0],
    radius: AutoMovieArchetypeMeasure.product([0.5, side]),
  });
  const stretcherLeaf = AutoMovieArchetypeBar.between({
    matter: matter("aluminium", colors.rib, 2700),
    from: [0, 0, 0],
    to: [0, rod, 0],
    radius: build.stretcherRadius,
  });
  const canopyRadius: M = AutoMovieArchetypeMeasure.product([0.5, canopy]);
  const canopyHeight: M = AutoMovieArchetypeMeasure.product([
    rib,
    AutoMovieArchetypeMeasure.cos(opening),
  ]);
  const couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [];
  const ribRatio: M = AutoMovieArchetypeMeasure.ratio(open ? -opening : opening, stroke);
  const stretcherRatio: M = AutoMovieArchetypeMeasure.ratio(
    open ? AutoMovieArchetypeMeasure.product([-1, stretcherAngle]) : stretcherAngle,
    stroke,
  );
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    runner: { joint: "runner" },
  };
  for (let i = 0; i < ribCount; ++i) {
    const bearing = (360 / ribCount) * i;
    const mount = AutoMovieArchetypeLocalFrame.turns(
      [0, notch, hub],
      [
        { axis: "y", degrees: bearing },
        { axis: "z", degrees: 90 },
        ...(open ? [{ axis: "y" as const, degrees: opening }] : []),
      ],
    );
    ports[`ribMount${i}`] = { frame: mount, accepts: "support" };
    uses[`rib${i}`] = AutoMovieArchetypePart.use(ribLeaf);
    joins[`rib${i}`] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", `ribMount${i}`),
      AutoMovieArchetypePart.ref(`rib${i}`, "base"),
      open ? [-opening, 0] : [0, opening],
      { drive: "follower" },
    );
    controls[`rib${i}`] = { joint: `rib${i}` };
    couplings.push(
      AutoMovieArchetypeCoupling.follow(
        { id: `rib${i}Follows`, leader: "runner", follower: `rib${i}` },
        ribRatio,
      ),
    );
    // Stretcher mounts on the moving runner collar and hinges toward its rib pin as a follower.
    runnerPorts[`stretcherMount${i}`] = {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, 0, hub],
        [
          { axis: "y", degrees: bearing },
          ...(open ? [{ axis: "x" as const, degrees: 180 }, { axis: "z" as const, degrees: stretcherAngle }] : []),
        ],
      ),
      accepts: "support",
    };
    uses[`stretcher${i}`] = AutoMovieArchetypePart.use(stretcherLeaf);
    joins[`stretcher${i}`] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("runner", `stretcherMount${i}`),
      AutoMovieArchetypePart.ref(`stretcher${i}`, "base"),
      open ? [AutoMovieArchetypeMeasure.product([-1, stretcherAngle]), 0] : [0, stretcherAngle],
      { drive: "follower" },
    );
    couplings.push(
      AutoMovieArchetypeCoupling.follow(
        { id: `stretcher${i}Follows`, leader: "runner", follower: `stretcher${i}` },
        stretcherRatio,
      ),
    );
    if (open) {
      // Drawn-only canopy gore between adjacent ribs.
      const nextBearing = (360 / ribCount) * ((i + 1) % ribCount);
      const ax: M = AutoMovieArchetypeMeasure.product([canopyRadius, AutoMovieArchetypeMeasure.cos(bearing)]);
      const az: M = AutoMovieArchetypeMeasure.product([canopyRadius, AutoMovieArchetypeMeasure.sin(bearing)]);
      const bx: M = AutoMovieArchetypeMeasure.product([canopyRadius, AutoMovieArchetypeMeasure.cos(nextBearing)]);
      const bz: M = AutoMovieArchetypeMeasure.product([canopyRadius, AutoMovieArchetypeMeasure.sin(nextBearing)]);
      const goreY: M = AutoMovieArchetypeMeasure.product([-1, canopyHeight]);
      const goreLeaf = AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "loft",
            outer: [
              [{ x: 0, y: 0, z: 0 }, { x: ax, y: goreY, z: az }, { x: bx, y: goreY, z: bz }],
              [{ x: 0, y: side, z: 0 }, { x: ax, y: AutoMovieArchetypeMeasure.sum([goreY, side]), z: az }, { x: bx, y: AutoMovieArchetypeMeasure.sum([goreY, side]), z: bz }],
            ],
          },
          color: colors.canopy,
          weight: { type: "drawing" },
        },
        ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
      });
      ports[`canopyMount${i}`] = {
        frame: AutoMovieArchetypeLocalFrame.turns([0, notch, 0], []),
        accepts: "support",
      };
      uses[`canopy${i}`] = AutoMovieArchetypePart.use(goreLeaf);
      joins[`canopy${i}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", `canopyMount${i}`),
        AutoMovieArchetypePart.ref(`canopy${i}`, "base"),
      );
    }
  }
  uses.runner = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({ ...runnerSolid, ports: runnerPorts }),
  );
  joins.runner = AutoMovieArchetypePart.slide(
    AutoMovieArchetypePart.ref("root", "runnerMount"),
    AutoMovieArchetypePart.ref("runner", "base"),
    [0, stroke],
  );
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
            radius: canopyRadius,
          }),
        }
      : {}),
  };
  const root = AutoMovieArchetypePart.frame(ports, sites);
  uses.root = AutoMovieArchetypePart.use(root);
  const fixed: Partial<Record<"ribs" | "length" | "canopy" | "gripDiameter", number>> = { ribs };
  if (typeof length === "number") fixed.length = length;
  if (typeof canopy === "number") fixed.canopy = canopy;
  if (typeof gripDiameter === "number") fixed.gripDiameter = gripDiameter;
  const draw = AutoMovieArchetypeDraw.draw({
    family: "umbrella",
    units: { ...units, ribs: "" },
    fixed,
    choices: {
      model: { value: modelName, options: { classic: {}, exec: {} } },
    },
    limits: {
      ribs: AutoMovieArchetypeDraw.limitCount<"ribs">(3, "Three or more ribs enclose the canopy.", mostRibs),
      length: AutoMovieArchetypeDraw.limitPositive<"length">("m", "Umbrella length must be positive."),
      canopy: AutoMovieArchetypeDraw.limitPositive<"canopy">("m", "Canopy span must be positive."),
      gripDiameter: AutoMovieArchetypeDraw.limitPositive<"gripDiameter">("m", "Grip diameter must be positive."),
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
      runner: AutoMovieArchetypePart.ref("runner", "runner"),
      ...(open ? { canopy: AutoMovieArchetypePart.ref("root", "canopy") } : {}),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    ...(couplings.length > 0 ? { rig: { couplings } } : {}),
    draw,
  });
}
