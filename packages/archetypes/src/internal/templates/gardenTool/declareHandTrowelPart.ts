import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeGardenTool } from "../../../templates/props/tool/AutoMovieArchetypeGardenTool";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const ENDS: number = 0.85;
const BELLY: number = 0.15;

/** A hand trowel along `+Z` from its butt, its scoop resting on the ground. */
export function declareHandTrowelPart(
  params: AutoMovieArchetypeGardenTool.IHandTrowelPartParams,
  reference: Readonly<Record<AutoMovieArchetypeGardenTool.HandTrowelDimension, number>>,
  form: Readonly<AutoMovieArchetypeGardenTool.IHandTrowelForm>,
  colors: Readonly<AutoMovieArchetypeGardenTool.IColors["handTrowel"]>,
): IAutoMoviePartAssembly {
  const keys = [
    "handleLength",
    "handleDiameter",
    "neckLength",
    "neckDiameter",
    "bladeLength",
    "bladeWidth",
    "bladeDepth",
    "bladeThickness",
  ] as const;
  const same: boolean =
    keys.every((key) => params[key] === undefined || params[key] === reference[key]) &&
    params.handle === undefined &&
    params.form === undefined;
  const kg: number | undefined = params.kg ?? (same ? reference.mass : undefined);
  const allocated: boolean = kg !== undefined;
  const mergedForm: AutoMovieArchetypeGardenTool.IHandTrowelForm = { ...form, ...params.form };
  const mergedColors = { ...colors, ...params.colors };

  const handleLength: M = params.handleLength ?? reference.handleLength;
  const handleDiameter: M = params.handleDiameter ?? reference.handleDiameter;
  const neckLength: M = params.neckLength ?? reference.neckLength;
  const neckDiameter: M = params.neckDiameter ?? reference.neckDiameter;
  const bladeLength: M = params.bladeLength ?? reference.bladeLength;
  const bladeWidth: M = params.bladeWidth ?? reference.bladeWidth;
  const bladeDepth: M = params.bladeDepth ?? reference.bladeDepth;
  const bladeThickness: M = params.bladeThickness ?? reference.bladeThickness;

  const radius: M = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const neck: M = AutoMovieArchetypeMeasure.product([0.5, neckDiameter]);
  const start: M = AutoMovieArchetypeMeasure.sum([handleLength, neckLength]);
  const middle: M = AutoMovieArchetypeMeasure.sum([start, AutoMovieArchetypeMeasure.product([0.5, bladeLength])]);

  const woodMatter = {
    ...(allocated
      ? { ...AutoMovieArchetypeMatter.shared("wood"), weight: { type: "allocated" as const, density: 1 } }
      : AutoMovieArchetypeMatter.weighed("wood")),
    color: mergedColors.handle,
  };
  const steelBase = allocated
    ? { ...AutoMovieArchetypeMatter.shared("steel"), weight: { type: "allocated" as const, density: mergedForm.steelDensity } }
    : AutoMovieArchetypeMatter.weighed("steel");
  const neckMatter = {
    ...steelBase,
    color: mergedColors.neck,
  };
  const bladeMatter = {
    ...steelBase,
    color: mergedColors.blade,
  };

  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const socketFrame = AutoMovieArchetypeLocalFrame.turns([0, radius, handleLength], [{ axis: "x", degrees: -90 }]);
  const forwardFrame = AutoMovieArchetypeLocalFrame.turns([0, radius, 0], [{ axis: "x", degrees: 90 }]);
  const bladeFrame = AutoMovieArchetypeLocalFrame.turns(
    [0, AutoMovieArchetypeMeasure.product([0.5, bladeThickness]), middle],
    [{ axis: "x", degrees: 90 }],
  );

  const rootPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    neckMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    bladeMount: AutoMovieArchetypeLocalFrame.port(bladeFrame, "support"),
    handleMount: AutoMovieArchetypeLocalFrame.port(params.handle === undefined ? forwardFrame : socketFrame, "support"),
  };
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    scoopBlade: AutoMovieArchetypeContact.top({
      frame: AutoMovieArchetypeLocalFrame.turns([0, bladeThickness, middle], []),
      width: bladeWidth,
      depth: bladeLength,
    }),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    neck: AutoMovieArchetypePart.use(
      AutoMovieArchetypeBar.between({
        matter: neckMatter,
        radius: neck,
        from: [0, AutoMovieArchetypeMeasure.sum([bladeThickness, neck]), AutoMovieArchetypeMeasure.sum([start, neckDiameter])],
        to: [0, radius, handleLength],
      }),
    ),
    blade: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          ...bladeMatter,
          shape: { type: "box", width: bladeWidth, height: bladeLength, depth: bladeThickness },
        },
        ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
        drawing: scoopOf(mergedForm, bladeLength, bladeWidth, bladeDepth, bladeThickness),
      }),
    ),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    neck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "neckMount"), AutoMovieArchetypePart.ref("neck", "base")),
    blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
    handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
  };
  const sites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {
    scoopBlade: AutoMovieArchetypePart.ref("root", "scoopBlade"),
  };

  if (params.handle === undefined) {
    uses.handle = AutoMovieArchetypePart.use(
      AutoMovieArchetypeTurned.solid({
        matter: woodMatter,
        stations: [
          { y: 0, radius: AutoMovieArchetypeMeasure.product([ENDS, radius]) },
          { y: AutoMovieArchetypeMeasure.product([BELLY, handleLength]), radius },
          { y: handleLength, radius: AutoMovieArchetypeMeasure.product([ENDS, radius]) },
        ],
      }),
    );
    rootSites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, radius, AutoMovieArchetypeMeasure.product([0.5, handleLength])],
        [0, 1, 0],
        [0, 0, 1],
      ),
      length: handleLength,
      radius,
    });
    sites.grip = AutoMovieArchetypePart.ref("root", "grip");
  } else {
    uses.handle = asHandleUse(params.handle);
    sites.grip = AutoMovieArchetypePart.ref("handle", "grip");
  }

  const root = AutoMovieArchetypePart.frame(rootPorts, rootSites);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites,
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function asHandleUse(handle: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse {
  if (!("part" in handle)) {
    return AutoMovieArchetypePart.use(handle, { slot: { demand: { mount: "base" } } });
  }
  const { part, ...rest } = handle;
  return AutoMovieArchetypePart.use(part, {
    ...rest,
    slot: AutoMovieArchetypePart.slot(rest.slot, { mount: "base" }),
  });
}

/** The bent scoop loft from neck to tip, its `+Y` toward the tip and `+Z` down. */
function scoopOf(
  { scoop, trough }: AutoMovieArchetypeGardenTool.IHandTrowelForm,
  length: M,
  width: M,
  depth: M,
  thickness: M,
): NonNullable<IAutoMoviePartLeaf["drawing"]> {
  return AutoMovieArchetypeSketch.loft<string>(
    scoop.map(({ along, size }) => {
      const row = (side: 1 | -1): AutoMovieArchetypeSketch.ISection["outline"] =>
        trough.map(({ across, up }) => ({
          point: [
            AutoMovieArchetypeMeasure.product([across * size, width]),
            AutoMovieArchetypeMeasure.difference(
              AutoMovieArchetypeMeasure.product([-0.5 * side, thickness]),
              AutoMovieArchetypeMeasure.product([up * size, depth]),
            ),
          ],
          corner: true,
        }));
      return AutoMovieArchetypeSketch.section<string>(
        AutoMovieArchetypeMeasure.product([along - 0.5, length]),
        [...[...row(-1)].reverse(), ...row(1)],
      );
    }),
  );
}
