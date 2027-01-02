import { CRAFT_TOOL_FORMS } from "./CRAFT_TOOL_FORMS";
import { CRAFT_TOOL_COLORS } from "./CRAFT_TOOL_COLORS";
import { CRAFT_TOOL_UNITS } from "./CRAFT_TOOL_UNITS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeCraftTool } from "../../../templates/props/tool/AutoMovieArchetypeCraftTool";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const SIZES: Readonly<Record<AutoMovieArchetypeCraftTool.Kind, Readonly<Record<string, number>>>> = {
  paintbrush: { length: 0.28, radius: 0.004, grip: 0.11, tipLength: 0.03, tipRadius: 0.0025, ferrule: 0.012, belly: 0.008, bellyHeight: 0.015 },
  baton: { length: 0.4, radius: 0.004, grip: 0.08 },
  needle: { length: 0.045, radius: 0.0005, grip: 0.015, eye: 0.006 },
  knittingNeedle: { length: 0.35, radius: 0.0015, grip: 0.05, tipLength: 0.02, stitch: 0.01, knob: 0.0025, knobLength: 0.006 },
  loopTool: { length: 0.18, radius: 0.004, grip: 0.09, loop: 0.008, wire: 0.0005 },
};

/** A slender hand tool worked by its tip, along +Z from butt to tip. */
export function declareCraftToolPart(
  params: AutoMovieArchetypeCraftTool.IPartParams = {},
): IAutoMoviePartAssembly {
  const forms: typeof AutoMovieArchetypeCraftTool.FORMS = CRAFT_TOOL_FORMS;
  const colorsInput: typeof AutoMovieArchetypeCraftTool.COLORS = CRAFT_TOOL_COLORS;
  const units: typeof AutoMovieArchetypeCraftTool.UNITS = CRAFT_TOOL_UNITS;
  const kind = params.kind ?? "paintbrush";
  const form = params.form ?? forms[kind];
  const defaults = SIZES[kind];
  const colors = { ...colorsInput[form.material], ...params.colors };
  const get = (key: string, fallback = 0): M =>
    ((params as Readonly<Record<string, unknown>>)[key] as M | undefined) ?? defaults[key] ?? fallback;
  const length = get("length");
  const radius = get("radius");
  const gripLength = get("grip");
  const tipLength = get("tipLength");
  const tipRadius = get("tipRadius");
  const ferruleLength = get("ferrule");
  const bellyRadius = get("belly");
  const bellyHeight = get("bellyHeight");
  const knob = get("knob", 0.0025);
  const knobLength = get("knobLength", 0.006);
  const knobChamfer: M | undefined = (params as Readonly<Record<string, M | undefined>>).knobChamfer;
  const flat: M | undefined = (params as Readonly<Record<string, M | undefined>>).flat;
  const eyeWidth: M | undefined = (params as Readonly<Record<string, M | undefined>>).eyeWidth;
  const give: M | undefined = params.give;
  const loop = get("loop");
  const wire = get("wire");
  const kg = params.kg;
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const alongZ = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]);
  const atZ = (z: M): ReturnType<typeof AutoMovieArchetypeLocalFrame.turns> =>
    AutoMovieArchetypeLocalFrame.turns([0, 0, z], [{ axis: "x", degrees: 90 }]);

  const hasFerrule = form.end === "hairs" && typeof ferruleLength === "number" ? ferruleLength > 0 : form.end === "hairs";
  const shaftEnd = form.end === "hairs"
    ? AutoMovieArchetypeMeasure.difference(
        AutoMovieArchetypeMeasure.difference(length, tipLength),
        ferruleLength,
      )
    : length;
  const shaftLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter(form.material, colors.shaft, form.material === "steel" ? 7850 : 800),
    stations: form.butt === "eye"
      ? [
          // Tapered needle shaft narrowing toward the working point.
          { y: 0, radius },
          { y: AutoMovieArchetypeMeasure.product([0.75, shaftEnd]), radius },
          { y: shaftEnd, radius: AutoMovieArchetypeMeasure.product([0.2, radius]) },
        ]
      : form.end === "point"
        ? [
            { y: 0, radius },
            { y: AutoMovieArchetypeMeasure.difference(shaftEnd, tipLength), radius },
            { y: shaftEnd, radius: AutoMovieArchetypeMeasure.product([0.2, radius]) },
          ]
        : [{ y: 0, radius }, { y: shaftEnd, radius }],
    ...(flat === undefined ? {} : { drawing: AutoMovieArchetypeFinish.eased({ edge: flat }) }),
  });
  const suppliedHandle = params.handle !== undefined;
  const handleUse: IAutoMoviePartUse = params.handle === undefined
    ? AutoMovieArchetypePart.use(shaftLeaf)
    : ("part" in params.handle
        ? AutoMovieArchetypePart.use(params.handle.part, {
            ...params.handle,
            slot: AutoMovieArchetypePart.slot(params.handle.slot, { mount: "base", sites: { grip: { surface: "point" } } }),
          })
        : AutoMovieArchetypePart.use(params.handle, {
            slot: { demand: { mount: "base", sites: { grip: { surface: "point" } } } },
          }));
  const uses: Record<string, IAutoMoviePartUse> = {
    shaft: handleUse,
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {
    shaft: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "shaftMount"),
      AutoMovieArchetypePart.ref("shaft", "base"),
    ),
  };
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    shaftMount: { frame: alongZ, accepts: "support" },
  };
  if (form.end === "hairs") {
    if (hasFerrule) {
      const ferruleLeaf = AutoMovieArchetypeTurned.solid({
        matter: matter("steel", colors.ferrule ?? colors.shaft, 7850),
        stations: [
          { y: 0, radius: AutoMovieArchetypeMeasure.greatest([radius, tipRadius]) },
          { y: ferruleLength, radius: AutoMovieArchetypeMeasure.greatest([radius, tipRadius]) },
        ],
      });
      ports.ferruleMount = { frame: atZ(shaftEnd), accepts: "support" };
      uses.ferrule = AutoMovieArchetypePart.use(ferruleLeaf);
      joins.ferrule = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "ferruleMount"),
        AutoMovieArchetypePart.ref("ferrule", "base"),
      );
    }
    const hairStart = AutoMovieArchetypeMeasure.sum([shaftEnd, ferruleLength]);
    const bellyMid = AutoMovieArchetypeMeasure.least([
      bellyHeight,
      AutoMovieArchetypeMeasure.product([0.5, tipLength]),
    ]);
    const hairDensity = "density" in form && typeof form.density === "number" ? form.density : 575;
    const hairs = AutoMovieArchetypeTurned.solid({
      matter: matter("fabric", colors.hairs, hairDensity),
      stations: [
        { y: 0, radius: AutoMovieArchetypeMeasure.greatest([radius, tipRadius]) },
        { y: bellyMid, radius: AutoMovieArchetypeMeasure.greatest([bellyRadius, radius, tipRadius]) },
        { y: tipLength, radius: AutoMovieArchetypeMeasure.product([0.2, tipRadius]) },
      ],
    });
    ports.hairsMount = { frame: atZ(hairStart), accepts: "support" };
    uses.hairs = AutoMovieArchetypePart.use(hairs);
    joins.hairs = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "hairsMount"),
      AutoMovieArchetypePart.ref("hairs", "base"),
    );
  } else if (form.end === "loop") {
    const loopDensity = "density" in form && typeof form.density === "number" ? form.density : 7850;
    const loopLeaf = AutoMovieArchetypeTurned.torus({
      matter: matter("steel", colors.loop, loopDensity),
      radius: loop,
      tube: wire,
    });
    ports.loopMount = {
      frame: atZ(AutoMovieArchetypeMeasure.difference(length, loop)),
      accepts: "support",
    };
    uses.loop = AutoMovieArchetypePart.use(loopLeaf);
    joins.loop = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "loopMount"),
      AutoMovieArchetypePart.ref("loop", "base"),
    );
  }
  if (form.butt !== "plain" && form.butt !== "eye") {
    const endScale = "ends" in form.butt && typeof form.butt.ends === "number" ? form.butt.ends : 1;
    const endRadius = AutoMovieArchetypeMeasure.product([endScale, knob]);
    const knobLeaf = AutoMovieArchetypeTurned.solid({
      matter: matter(
        form.butt.material === "cork" ? "cork" : "wood",
        form.butt.material === "cork" ? colors.cork : colors.knob,
        form.butt.material === "cork" ? 240 : 800,
      ),
      stations: [
        { y: 0, radius: endRadius },
        { y: AutoMovieArchetypeMeasure.product([0.5, knobLength]), radius: knob },
        { y: knobLength, radius: endRadius },
      ],
      ...(knobChamfer === undefined ? {} : { drawing: AutoMovieArchetypeFinish.eased({ edge: knobChamfer }) }),
    });
    ports.knobMount = { frame: atZ(0), accepts: "support" };
    uses.knob = AutoMovieArchetypePart.use(knobLeaf);
    joins.knob = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "knobMount"),
      AutoMovieArchetypePart.ref("knob", "base"),
    );
  }
  const heldRadius = form.butt !== "plain" && form.butt !== "eye" && form.butt.held ? knob : radius;
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    ...(suppliedHandle
      ? {}
      : {
          grip: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing(
              [0, 0, AutoMovieArchetypeMeasure.product([0.5, gripLength])],
              [0, -1, 0],
              [0, 0, 1],
            ),
            length: gripLength,
            radius: heldRadius,
          }),
        }),
    tip: AutoMovieArchetypeContact.tip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, length], [0, 0, 1], [1, 0, 0]),
    }),
  };
  if (form.end === "point" && form.stitch) {
    rootSites.stitch = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, radius, AutoMovieArchetypeMeasure.difference(length, get("stitch"))],
        [0, 1, 0],
        [1, 0, 0],
      ),
      width: AutoMovieArchetypeMeasure.product([2, radius]),
      depth: AutoMovieArchetypeMeasure.product([2, radius]),
    });
  }
  if (form.butt === "eye") {
    rootSites.eye = eyeWidth === undefined
      ? AutoMovieArchetypeContact.point({
          frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.5, get("eye")])], []),
        })
      : AutoMovieArchetypeContact.pad({
          frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.5, get("eye")])], []),
          width: eyeWidth,
          depth: get("eye"),
        });
  }
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  const publishedSites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> =
    Object.fromEntries(
      Object.keys(rootSites).map((name) => [name, AutoMovieArchetypePart.ref("root", name)]),
    );
  if (suppliedHandle) {
    publishedSites.grip = AutoMovieArchetypePart.ref("shaft", "grip");
  }
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: publishedSites,
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: {
      family: "craftTool",
      units: { ...units, ...(give === undefined ? {} : { give: "m" as const }) },
      ...(typeof give === "number" ? { fixed: { give } } : {}),
      ...(give === undefined
        ? {}
        : {
            limits: {
              give: AutoMovieArchetypeDraw.limitRange("m", 0, null, "Tip give is non-negative."),
            },
          }),
      choices: {
        kind: {
          value: kind,
          options: { paintbrush: {}, baton: {}, needle: {}, knittingNeedle: {}, loopTool: {} },
        },
        form: {
          value: form.name,
          options: { [form.name]: {} },
        },
      },
    },
  });
}
