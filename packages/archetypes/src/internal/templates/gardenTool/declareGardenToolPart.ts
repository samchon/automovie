import { GARDEN_TOOL_REFERENCE } from "./GARDEN_TOOL_REFERENCE";
import { GARDEN_TOOLS_FORMS } from "./GARDEN_TOOLS_FORMS";
import { GARDEN_TOOL_COLORS } from "./GARDEN_TOOL_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { AutoMovieArchetypeGardenTool } from "../../../templates/props/tool/AutoMovieArchetypeGardenTool";
import { buildNurseryPot } from "./buildNurseryPot";
import { buildRootedShoot } from "./buildRootedShoot";
import { declareHandTrowelPart } from "./declareHandTrowelPart";
import { declarePruningShearsPart } from "./declarePruningShearsPart";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare the garden tool or plant of the requested kind. */
export function declareGardenToolPart(
  params: AutoMovieArchetypeGardenTool.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeGardenTool.REFERENCE = GARDEN_TOOL_REFERENCE;
  const forms: AutoMovieArchetypeGardenTool.IForms = GARDEN_TOOLS_FORMS;
  const colors: AutoMovieArchetypeGardenTool.IColors = GARDEN_TOOL_COLORS;
  switch (params.kind) {
    case undefined:
    case "handTrowel":
      return declareHandTrowelPart(params, reference.handTrowel, forms.handTrowel, colors.handTrowel);
    case "pruningShears":
      return declarePruningShearsPart(params, reference.pruningShears, forms.pruningShears, colors.pruningShears);
    case "nurseryPot":
      return declareNurseryPot(params, reference.nurseryPot, forms.nurseryPot, colors.nurseryPot);
    case "seedling":
      return declareSeedling(params, reference.seedling, forms.seedling, colors.seedling);
    case "seedlingPlug":
      return declareSeedlingPlug(params, reference.seedlingPlug, forms.seedlingPlug, colors.seedlingPlug);
  }
}

function declareNurseryPot(
  params: AutoMovieArchetypeGardenTool.INurseryPotPartParams,
  reference: Readonly<Record<AutoMovieArchetypeGardenTool.NurseryPotDimension, number>>,
  form: Readonly<AutoMovieArchetypeGardenTool.INurseryPotForm>,
  colors: Readonly<AutoMovieArchetypeGardenTool.IColors["nurseryPot"]>,
): IAutoMoviePartAssembly {
  const keys = ["potTopDiameter", "potBottomDiameter", "potHeight", "potWall"] as const;
  const same: boolean =
    keys.every((key) => params[key] === undefined || params[key] === reference[key]) &&
    params.form === undefined;
  const kg: number | undefined = params.kg ?? (same ? reference.mass : undefined);
  const size = {
    potTopDiameter: params.potTopDiameter ?? reference.potTopDiameter,
    potBottomDiameter: params.potBottomDiameter ?? reference.potBottomDiameter,
    potHeight: params.potHeight ?? reference.potHeight,
    potWall: params.potWall ?? reference.potWall,
  };
  const rim = params.form?.rim ?? form.rim;
  const pot = buildNurseryPot(size, rim, params.colors?.pot ?? colors.pot, kg !== undefined);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const root = AutoMovieArchetypePart.frame(
    {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      potMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
      rimMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, pot.bandY, 0], []), "support"),
    },
    {
      pot: pot.potSite,
      potInside: AutoMovieArchetypeContact.inside({
        frame: AutoMovieArchetypeLocalFrame.turns([0, pot.room.floor, 0], []),
        radius: pot.room.bottomRadius,
      }),
    },
  );
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      pot: AutoMovieArchetypePart.use(pot.potLeaf),
      rim: AutoMovieArchetypePart.use(pot.rimLeaf),
    },
    joins: {
      pot: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "potMount"), AutoMovieArchetypePart.ref("pot", "base")),
      rim: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "rimMount"), AutoMovieArchetypePart.ref("rim", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      pot: AutoMovieArchetypePart.ref("root", "pot"),
      potInside: AutoMovieArchetypePart.ref("root", "potInside"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function declareSeedling(
  params: AutoMovieArchetypeGardenTool.ISeedlingPartParams,
  reference: Readonly<Record<AutoMovieArchetypeGardenTool.SeedlingDimension, number>>,
  form: Readonly<AutoMovieArchetypeGardenTool.ISeedlingForm>,
  colors: Readonly<AutoMovieArchetypeGardenTool.IColors["seedling"]>,
): IAutoMoviePartAssembly {
  const keys = [
    "potTopDiameter",
    "potBottomDiameter",
    "potHeight",
    "potWall",
    "stemHeight",
    "stemDiameter",
    "leafLength",
    "leafWidth",
  ] as const;
  const same: boolean =
    keys.every((key) => params[key] === undefined || params[key] === reference[key]) &&
    params.form === undefined;
  const kg: number | undefined = params.kg ?? (same ? reference.mass : undefined);
  const allocated: boolean = kg !== undefined;
  const mergedForm: AutoMovieArchetypeGardenTool.ISeedlingForm = { ...form, ...params.form };
  const mergedColors = { ...colors, ...params.colors };
  const potSize = {
    potTopDiameter: params.potTopDiameter ?? reference.potTopDiameter,
    potBottomDiameter: params.potBottomDiameter ?? reference.potBottomDiameter,
    potHeight: params.potHeight ?? reference.potHeight,
    potWall: params.potWall ?? reference.potWall,
  };
  const shootSize = {
    stemHeight: params.stemHeight ?? reference.stemHeight,
    stemDiameter: params.stemDiameter ?? reference.stemDiameter,
    leafLength: params.leafLength ?? reference.leafLength,
    leafWidth: params.leafWidth ?? reference.leafWidth,
  };
  const pot = buildNurseryPot(potSize, mergedForm.rim, mergedColors.pot, allocated, mergedForm.potDensity);
  const shoot = buildRootedShoot(pot.room, shootSize, mergedForm, mergedColors, allocated);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const rootPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    potMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    rimMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, pot.bandY, 0], []), "support"),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    pot: AutoMovieArchetypePart.use(pot.potLeaf),
    rim: AutoMovieArchetypePart.use(pot.rimLeaf),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    pot: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "potMount"), AutoMovieArchetypePart.ref("pot", "base")),
    rim: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "rimMount"), AutoMovieArchetypePart.ref("rim", "base")),
  };
  for (const [name, entry] of Object.entries(shoot.leaves)) {
    rootPorts[`${name}Mount`] = AutoMovieArchetypeLocalFrame.port(entry.mount, "support");
    uses[name] = AutoMovieArchetypePart.use(entry.leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", `${name}Mount`), AutoMovieArchetypePart.ref(name, "base"));
  }
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = { pot: pot.potSite, ...shoot.sites };
  const sites: Record<string, IAutoMoviePartRef> = Object.fromEntries(
    Object.keys(rootSites).map((name) => [name, AutoMovieArchetypePart.ref("root", name)]),
  );
  const root = AutoMovieArchetypePart.frame(rootPorts, rootSites);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    ...(shoot.draw === undefined ? {} : { draw: shoot.draw }),
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites,
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function declareSeedlingPlug(
  params: AutoMovieArchetypeGardenTool.ISeedlingPlugPartParams,
  reference: Readonly<Record<AutoMovieArchetypeGardenTool.SeedlingPlugDimension, number>>,
  form: Readonly<AutoMovieArchetypeGardenTool.ISeedlingPlugForm>,
  colors: Readonly<AutoMovieArchetypeGardenTool.IColors["seedlingPlug"]>,
): IAutoMoviePartAssembly {
  const keys = [
    "rootTopDiameter",
    "rootBottomDiameter",
    "rootHeight",
    "stemHeight",
    "stemDiameter",
    "leafLength",
    "leafWidth",
  ] as const;
  const same: boolean =
    keys.every((key) => params[key] === undefined || params[key] === reference[key]) &&
    params.form === undefined;
  const kg: number | undefined = params.kg ?? (same ? reference.mass : undefined);
  const allocated: boolean = kg !== undefined;
  const mergedForm: AutoMovieArchetypeGardenTool.ISeedlingPlugForm = { ...form, ...params.form };
  const mergedColors = { ...colors, ...params.colors };
  const rootHeight: M = params.rootHeight ?? reference.rootHeight;
  const soil = {
    floor: 0,
    top: rootHeight,
    bottomRadius: AutoMovieArchetypeMeasure.product([0.5, params.rootBottomDiameter ?? reference.rootBottomDiameter]),
    topRadius: AutoMovieArchetypeMeasure.product([0.5, params.rootTopDiameter ?? reference.rootTopDiameter]),
  };
  const shootSize = {
    stemHeight: params.stemHeight ?? reference.stemHeight,
    stemDiameter: params.stemDiameter ?? reference.stemDiameter,
    leafLength: params.leafLength ?? reference.leafLength,
    leafWidth: params.leafWidth ?? reference.leafWidth,
  };
  const shoot = buildRootedShoot(soil, shootSize, mergedForm, mergedColors, allocated);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const rootPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed> = {};
  for (const [name, entry] of Object.entries(shoot.leaves)) {
    rootPorts[`${name}Mount`] = AutoMovieArchetypeLocalFrame.port(entry.mount, "support");
    uses[name] = AutoMovieArchetypePart.use(entry.leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", `${name}Mount`), AutoMovieArchetypePart.ref(name, "base"));
  }
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    ...shoot.sites,
    rootGrip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.product([0.5, rootHeight]), 0],
        [-1, 0, 0],
        [0, 1, 0],
      ),
      length: rootHeight,
      radius: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([soil.bottomRadius, soil.topRadius])]),
    }),
  };
  const sites: Record<string, IAutoMoviePartRef> = Object.fromEntries(
    Object.keys(rootSites).map((name) => [name, AutoMovieArchetypePart.ref("root", name)]),
  );
  const root = AutoMovieArchetypePart.frame(rootPorts, rootSites);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    ...(shoot.draw === undefined ? {} : { draw: shoot.draw }),
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites,
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
