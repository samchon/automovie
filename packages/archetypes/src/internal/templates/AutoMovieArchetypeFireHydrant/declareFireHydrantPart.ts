import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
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
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeFireHydrant } from "../../../templates/architecture/AutoMovieArchetypeFireHydrant";
import { FIRE_HYDRANT_CONSTANTS } from "./FIRE_HYDRANT_CONSTANTS";
const { FIRE_HYDRANT_BANDS, FIRE_HYDRANT_COLORS, FIRE_HYDRANT_REFERENCE, FIRE_HYDRANT_UNITS } = FIRE_HYDRANT_CONSTANTS;

type Dimension = AutoMovieArchetypeFireHydrant.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const diff = AutoMovieArchetypeMeasure.difference;
const BARREL_DRAWING = AutoMovieArchetypeFinish.turned({ meridian: [[1, 0], [1, 0.92], [0.92, 0.97], [0.8, 1]] });
const NUT_DRAWING = AutoMovieArchetypeFinish.turned({ meridian: [[1, 0], [1, 0.85], [0.85, 1], [0, 1]] });

const OUTLETS = {
  pumper: { part: "pumper", site: "pumper", axis: "z" as const, sign: 1 as const, bore: "pumperBore" as const, reach: "pumperReach" as const, reason: "The pumper nozzle reaches out of the barrel." },
  hoseLeft: { part: "hose-left", site: "leftHoseMouth", axis: "x" as const, sign: 1 as const, bore: "hoseBore" as const, reach: "hoseReach" as const, reason: "The hose nozzles reach out of the barrel." },
  hoseRight: { part: "hose-right", site: "rightHoseMouth", axis: "x" as const, sign: -1 as const, bore: "hoseBore" as const, reach: "hoseReach" as const, reason: "The hose nozzles reach out of the barrel." },
} as const;

const DEFAULT_OUTLETS: readonly AutoMovieArchetypeFireHydrant.Outlet[] = ["pumper", "hoseLeft", "hoseRight"];

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function rodLeaf(length: M, radius: M, color: string, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: length, outer: radius }] },
      material: "composite",
      color,
      weight: { type: "allocated", share: 1 },
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a ground-standing fire hydrant with operating nut and outlets. */
export function declareFireHydrantPart(params: AutoMovieArchetypeFireHydrant.IPartParams = {}): IAutoMoviePartAssembly {
  const b = FIRE_HYDRANT_BANDS;
  const r = FIRE_HYDRANT_REFERENCE;
  const outlets = params.outlets ?? DEFAULT_OUTLETS;
  const colors = { ...FIRE_HYDRANT_COLORS, ...params.colors };

  const diameter: M = params.diameter ?? r.diameter;
  const height: M = params.height ?? b.height!.value;
  const nozzleHeight: M = params.nozzleHeight ?? b.nozzleHeight!.value;
  const pumperBore: M = params.pumperBore ?? b.pumperBore!.value;
  const pumperReach: M = params.pumperReach ?? b.pumperReach!.value;
  const hoseBore: M = params.hoseBore ?? b.hoseBore!.value;
  const hoseReach: M = params.hoseReach ?? b.hoseReach!.value;
  const nut: M = params.nut ?? b.nut!.value;
  const nutHeight: M = params.nutHeight ?? nut;
  const mass: M = params.mass ?? r.mass;
  const nutTurn = params.nutTurn;

  const sizes: Record<"pumperBore" | "pumperReach" | "hoseBore" | "hoseReach", M> = {
    pumperBore, pumperReach, hoseBore, hoseReach,
  };
  const barrelHeight: M = diff(height, nutHeight);

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    barrel: { frame: place([0, 0, 0]), accepts: "support" },
    nut: { frame: place([0, height, 0], [0, 1, 0], [1, 0, 0]), accepts: "support" },
  };
  const bodySites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {};
  const uses: Record<string, IAutoMoviePartUse> = {
    barrel: AutoMovieArchetypePart.use(rodLeaf(barrelHeight, mul([0.5, diameter]), colors.body, BARREL_DRAWING)),
  };
  const joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {
    barrel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "barrel"), AutoMovieArchetypePart.ref("barrel", "origin")),
  };
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("frame", "base"),
    nut: AutoMovieArchetypePart.ref("nut", "nut"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    nut: AutoMovieArchetypePart.ref("nut", "nut"),
  };

  for (const outlet of outlets) {
    const info = OUTLETS[outlet];
    const bore = sizes[info.bore];
    const reach = sizes[info.reach];
    const out: P = info.axis === "z" ? [0, 0, info.sign] : [info.sign, 0, 0];
    const along: P = info.axis === "x" ? [0, 0, 1] : [1, 0, 0];
    const tip: P = info.axis === "z" ? [0, nozzleHeight, mul([info.sign, reach])] : [mul([info.sign, reach]), nozzleHeight, 0];
    const site = AutoMovieArchetypeContact.round({ radius: mul([0.5, bore]), frame: place(tip, out, along) });
    bodySites[info.site] = site;
    framePorts[info.part] = { frame: place([0, nozzleHeight, 0], out, along), accepts: "support" };
    framePorts[info.site] = { frame: site.frame, accepts: "support" };
    uses[info.part] = AutoMovieArchetypePart.use(rodLeaf(reach, mul([0.5, bore]), colors.body));
    joins[info.part] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", info.part), AutoMovieArchetypePart.ref(info.part, "origin"));
    ports[info.site] = AutoMovieArchetypePart.ref("frame", info.site);
    sites[info.site] = AutoMovieArchetypePart.ref("frame", info.site);
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, bodySites));

  const nutSite = AutoMovieArchetypeContact.round({ radius: mul([0.5, nut]), frame: place([0, nutHeight, 0], [0, 1, 0], [1, 0, 0]) });
  uses.nut = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({
      element: { shape: { type: "tube", stations: [{ y: 0, outer: mul([0.5, nut]) }, { y: nutHeight, outer: mul([0.5, nut]) }] }, material: "composite", color: colors.nut, weight: { type: "allocated", share: 1 } },
      ports: { hinge: { frame: place([0, nutHeight, 0], [0, 1, 0], [1, 0, 0]), accepts: "base" }, nut: { frame: place([0, nutHeight, 0], [0, 1, 0], [1, 0, 0]), accepts: "support" } },
      sites: { nut: nutSite },
      drawing: NUT_DRAWING,
    }),
  );
  joins.nut = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("frame", "nut"),
    AutoMovieArchetypePart.ref("nut", "hinge"),
    nutTurn === undefined ? "endless" : [0, nutTurn],
  );

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ diameter, height, nozzleHeight, pumperBore, pumperReach, hoseBore, hoseReach, nut, nutHeight, mass, nutTurn })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    ...outlets.map((outlet) => ({
      terms: { [OUTLETS[outlet].reach]: 1, diameter: -0.5 },
      minimum: 0,
      open: "minimum" as const,
      reason: OUTLETS[outlet].reason,
    })),
    { terms: { height: 1, nutHeight: -1 }, minimum: 0, open: "minimum", reason: "The barrel rises beneath its operating nut." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "fireHydrant",
      units: FIRE_HYDRANT_UNITS,
      bands: b,
      fixed: numeric,
      constraints,
      limits: {
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "The hydrant has a mass."),
        diameter: AutoMovieArchetypeDraw.limitPositive("m", "The hydrant barrel has a diameter."),
        nutHeight: AutoMovieArchetypeDraw.limitPositive("m", "The operating nut has a height."),
        ...(nutTurn === undefined ? {} : { nutTurn: AutoMovieArchetypeDraw.limitPositive("degrees", "The operating nut turns from shut to open.") }),
      },
    }),
    uses,
    joins,
    controls: { nut: { joint: "nut" } },
    ports,
    sites,
    totalKg: mass,
  });
}
