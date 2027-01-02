import { FOLDING_KNIFE_SHAPE } from "./FOLDING_KNIFE_SHAPE";
import { FOLDING_KNIFE_COLORS } from "./FOLDING_KNIFE_COLORS";
import { FOLDING_KNIFE_UNITS } from "./FOLDING_KNIFE_UNITS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeBlade } from "../../../primitives/shapes/AutoMovieArchetypeBlade";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeFoldingKnife } from "../../../templates/props/tool/AutoMovieArchetypeFoldingKnife";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A folding knife whose shaped blade swings on a pivot from the handle slot to open. */
export function declareFoldingKnifePart(
  params: AutoMovieArchetypeFoldingKnife.IPartParams = {},
): IAutoMoviePartAssembly {
  const shapeInput: typeof AutoMovieArchetypeFoldingKnife.SHAPE = FOLDING_KNIFE_SHAPE;
  const colorsInput: typeof AutoMovieArchetypeFoldingKnife.COLORS = FOLDING_KNIFE_COLORS;
  const units: typeof AutoMovieArchetypeFoldingKnife.UNITS = FOLDING_KNIFE_UNITS;
  const shape = { ...shapeInput, ...params.shape };
  const colors = { ...colorsInput, ...params.colors };
  const blade: M = params.blade ?? 0.075;
  const handle: M = params.handle ?? 0.1;
  const width: M = params.width ?? 0.02;
  const thickness: M = params.thickness ?? 0.012;
  const bladeThickness: M = params.bladeThickness ?? 0.0025;
  const setback: M = params.setback ?? 0.008;
  const stud: M = params.stud ?? 0.008;
  const studRadius: M | undefined = params.studRadius;
  const studStand: M | undefined = params.studStand;
  const slot: M | undefined = params.slot;
  const edgeThickness: M | undefined = params.edgeThickness;
  const spacerHeight: M | undefined = params.spacerHeight;
  const ricasso: M | undefined = params.ricasso;
  const pointLength: M | undefined = params.pointLength;
  const bladeWidth: M = params.bladeWidth ?? AutoMovieArchetypeMeasure.product([0.7, width]);
  const pinRadius: M = params.pinRadius ?? AutoMovieArchetypeMeasure.product([0.1, width]);
  const allocated = params.kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const pivot = AutoMovieArchetypeMeasure.difference(handle, setback);
  const easedHandle = AutoMovieArchetypeFinish.eased({
    edge: AutoMovieArchetypeMeasure.product([0.15, thickness]),
  });
  const handleLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matter("plastic", colors.handle, 1200),
      shape: { type: "box", width: thickness, height: width, depth: handle },
    },
    ports: { base: { frame: identity, accepts: "both" } },
    drawing: easedHandle,
  });
  const spineHalf = AutoMovieArchetypeMeasure.product([0.5, bladeWidth]);
  const shoulderY =
    pointLength === undefined
      ? AutoMovieArchetypeMeasure.product([shape.shoulder, blade])
      : AutoMovieArchetypeMeasure.difference(blade, pointLength);
  const spineZ = AutoMovieArchetypeMeasure.product([shape.spine, spineHalf]);
  const edgeZ = AutoMovieArchetypeMeasure.product([shape.edge, spineHalf]);
  const tipZ = AutoMovieArchetypeMeasure.product([shape.tip, spineHalf]);
  const tipEdgeThick = AutoMovieArchetypeMeasure.product([shape.blunt, bladeThickness]);
  const grindRatio = shape.grind;
  const edgeThick: M = edgeThickness ?? AutoMovieArchetypeMeasure.product([grindRatio, bladeThickness]);
  const baseStation: AutoMovieArchetypeBlade.ISingleEdgeStation = {
    y: 0,
    edge: spineHalf,
    spine: AutoMovieArchetypeMeasure.product([-1, spineHalf]),
    thickness: bladeThickness,
    edgeThickness: edgeThick,
  };
  const shoulderStation: AutoMovieArchetypeBlade.ISingleEdgeStation = {
    y: shoulderY,
    edge: edgeZ,
    spine: AutoMovieArchetypeMeasure.product([-1, spineZ]),
    thickness: bladeThickness,
    edgeThickness: edgeThick,
  };
  const tipStation: AutoMovieArchetypeBlade.ISingleEdgeStation = {
    y: blade,
    edge: tipZ,
    spine: tipZ,
    thickness: tipEdgeThick,
    edgeThickness: tipEdgeThick,
  };
  const bladeStations: AutoMovieArchetypeBlade.ISingleStations = ricasso === undefined
    ? [baseStation, shoulderStation, tipStation]
    : [
        baseStation,
        {
          y: ricasso,
          edge: spineHalf,
          spine: AutoMovieArchetypeMeasure.product([-1, spineHalf]),
          thickness: bladeThickness,
          edgeThickness: bladeThickness,
        },
        shoulderStation,
        tipStation,
      ];
  const rawBlade = AutoMovieArchetypeBlade.single({
    matter: matter("steel", colors.blade, 7850),
    stations: bladeStations,
  });
  const studX: M = studStand === undefined ? 0 : studStand;
  const bladeLeaf = AutoMovieArchetypePart.leaf({
    ...rawBlade,
    ports: {
      ...rawBlade.ports,
      base: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: -90 }]),
        accepts: "both",
      },
    },
    sites: {
      tip: AutoMovieArchetypeContact.tip({
        frame: AutoMovieArchetypeLocalFrame.turns([0, blade, 0], []),
      }),
      stud: studRadius === undefined
        ? AutoMovieArchetypeContact.point({
            frame: AutoMovieArchetypeLocalFrame.turns([studX, stud, spineHalf], []),
          })
        : AutoMovieArchetypeContact.round({
            frame: AutoMovieArchetypeLocalFrame.turns([studX, stud, spineHalf], []),
            radius: studRadius,
          }),
      studPush: studRadius === undefined
        ? AutoMovieArchetypeContact.point({
            frame: AutoMovieArchetypeLocalFrame.turns([studX, stud, spineHalf], []),
          })
        : AutoMovieArchetypeContact.round({
            frame: AutoMovieArchetypeLocalFrame.turns([studX, stud, spineHalf], []),
            radius: studRadius,
          }),
    },
  });
  const pinLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matter("steel", colors.pivot, 7850),
      shape: {
        type: "box",
        width: AutoMovieArchetypeMeasure.product([2, bladeThickness]),
        height: AutoMovieArchetypeMeasure.product([2, pinRadius]),
        depth: AutoMovieArchetypeMeasure.product([2, pinRadius]),
      },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    handleMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.5, handle])], []),
      accepts: "support",
    },
    bladeMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, pivot], [{ axis: "z", degrees: -90 }]),
      accepts: "support",
    },
    pinMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, pivot], []),
      accepts: "support",
    },
  };
  const suppliedScales = params.scales !== undefined;
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = suppliedScales
    ? {}
    : {
        grip: AutoMovieArchetypeContact.grip({
          frame: AutoMovieArchetypeLocalFrame.facing(
            [0, AutoMovieArchetypeMeasure.product([-0.5, width]), AutoMovieArchetypeMeasure.product([0.5, handle])],
            [0, -1, 0],
            [0, 0, 1],
          ),
          length: handle,
          radius: halfWidth,
        }),
      };
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    root: AutoMovieArchetypePart.use(root),
    handle: params.scales === undefined
      ? AutoMovieArchetypePart.use(handleLeaf)
      : ("part" in params.scales
          ? AutoMovieArchetypePart.use(params.scales.part, {
              ...params.scales,
              slot: AutoMovieArchetypePart.slot(params.scales.slot, { mount: "base", sites: { grip: { surface: "point" } } }),
            })
          : AutoMovieArchetypePart.use(params.scales, {
              slot: { demand: { mount: "base", sites: { grip: { surface: "point" } } } },
            })),
    blade: AutoMovieArchetypePart.use(bladeLeaf),
    pin: AutoMovieArchetypePart.use(pinLeaf),
  };
  const fixed: Partial<
    Record<
      "blade" | "handle" | "width" | "thickness" | "bladeThickness" | "slot" | "spacerHeight",
      number
    >
  > = {};
  if (typeof blade === "number") fixed.blade = blade;
  if (typeof handle === "number") fixed.handle = handle;
  if (typeof width === "number") fixed.width = width;
  if (typeof thickness === "number") fixed.thickness = thickness;
  if (typeof bladeThickness === "number") fixed.bladeThickness = bladeThickness;
  if (typeof slot === "number") fixed.slot = slot;
  if (typeof spacerHeight === "number") fixed.spacerHeight = spacerHeight;
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins: {
      handle: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "handleMount"),
        AutoMovieArchetypePart.ref("handle", "base"),
      ),
      blade: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", "bladeMount"),
        AutoMovieArchetypePart.ref("blade", "base"),
        [0, 180],
      ),
      pin: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "pinMount"),
        AutoMovieArchetypePart.ref("pin", "base"),
      ),
    },
    controls: { blade: { joint: "blade" } },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      grip: suppliedScales
        ? AutoMovieArchetypePart.ref("handle", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
      tip: AutoMovieArchetypePart.ref("blade", "tip"),
      stud: AutoMovieArchetypePart.ref("blade", "stud"),
      studPush: AutoMovieArchetypePart.ref("blade", "studPush"),
    },
    ...(params.kg === undefined ? {} : { totalKg: params.kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "foldingKnife",
      units,
      fixed,
      limits: {
        blade: AutoMovieArchetypeDraw.limitPositive<never>("m", "Blade length must be positive."),
        handle: AutoMovieArchetypeDraw.limitPositive<never>("m", "Handle length must be positive."),
        width: AutoMovieArchetypeDraw.limitPositive<never>("m", "Handle width must be positive."),
        ...(slot === undefined
          ? {}
          : { slot: AutoMovieArchetypeDraw.limitPositive<never>("m", "Blade slot width must be positive.") }),
        ...(spacerHeight === undefined
          ? {}
          : { spacerHeight: AutoMovieArchetypeDraw.limitPositive<never>("m", "Back spacer height must be positive.") }),
      },
    }),
  });
}
