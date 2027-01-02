import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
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
import type { AutoMovieArchetypeGardenTool } from "../../../templates/props/tool/AutoMovieArchetypeGardenTool";
import { taperedLoft } from "./taperedLoft";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Bypass pruning shears lying flat with the pivot hinge over the origin. */
export function declarePruningShearsPart(
  params: AutoMovieArchetypeGardenTool.IPruningShearsPartParams,
  reference: Readonly<Record<AutoMovieArchetypeGardenTool.PruningShearsDimension, number>>,
  form: Readonly<AutoMovieArchetypeGardenTool.IPruningShearsForm>,
  colors: Readonly<AutoMovieArchetypeGardenTool.IColors["pruningShears"]>,
): IAutoMoviePartAssembly {
  const keys = [
    "handleLength",
    "gripLength",
    "handleWidth",
    "handleThickness",
    "handleSpread",
    "bladeLength",
    "bladeWidth",
    "bladeThickness",
    "opening",
  ] as const;
  const same: boolean =
    keys.every((key) => params[key] === undefined || params[key] === reference[key]) &&
    params.form === undefined;
  const kg: number | undefined = params.kg ?? (same ? reference.mass : undefined);
  const allocated: boolean = kg !== undefined;
  const mergedForm: AutoMovieArchetypeGardenTool.IPruningShearsForm = { ...form, ...params.form };
  const mergedColors = { ...colors, ...params.colors };

  const handleLength: M = params.handleLength ?? reference.handleLength;
  const gripLength: M = params.gripLength ?? reference.gripLength;
  const handleWidth: M = params.handleWidth ?? reference.handleWidth;
  const handleThickness: M = params.handleThickness ?? reference.handleThickness;
  const handleSpread: M = params.handleSpread ?? reference.handleSpread;
  const bladeLength: M = params.bladeLength ?? reference.bladeLength;
  const bladeWidth: M = params.bladeWidth ?? reference.bladeWidth;
  const bladeThickness: M = params.bladeThickness ?? reference.bladeThickness;
  const opening: M = params.opening ?? reference.opening;

  const middle: M = AutoMovieArchetypeMeasure.product([0.5, handleThickness]);
  const head: M = AutoMovieArchetypeMeasure.product([mergedForm.boltHead, bladeThickness]);
  const tang: M = AutoMovieArchetypeMeasure.difference(handleLength, gripLength);
  const tangWidth: M = AutoMovieArchetypeMeasure.product([2, mergedForm.tang, handleWidth]);
  const boltRadius: M = AutoMovieArchetypeMeasure.product([0.5, mergedForm.bolt, bladeWidth]);

  const steelBase = allocated
    ? { ...AutoMovieArchetypeMatter.shared("steel"), weight: { type: "allocated" as const, density: mergedForm.steelDensity } }
    : AutoMovieArchetypeMatter.weighed("steel");
  const gripMatter = {
    ...(allocated
      ? { ...AutoMovieArchetypeMatter.shared("plastic"), weight: { type: "allocated" as const, density: 1 } }
      : AutoMovieArchetypeMatter.weighed("plastic")),
    color: mergedColors.grip,
  };
  const boltMatter = { ...steelBase, color: mergedColors.bolt };
  const lowerBladeMatter = { ...steelBase, color: mergedColors.fixedBlade };
  const upperBladeMatter = { ...steelBase, color: mergedColors.turningBlade };

  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const gripZ: M = AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([tang, AutoMovieArchetypeMeasure.product([0.5, gripLength])])]);
  const bladeZ: M = AutoMovieArchetypeMeasure.product([0.5, bladeLength]);

  const buildHalf = (side: 1 | -1, relativeToMiddle: boolean) => {
    const half = side === 1 ? "lower" : "upper";
    const bladeMatter = side === 1 ? lowerBladeMatter : upperBladeMatter;
    const y: M = relativeToMiddle
      ? AutoMovieArchetypeMeasure.product([-0.5 * side, bladeThickness])
      : AutoMovieArchetypeMeasure.difference(middle, AutoMovieArchetypeMeasure.product([0.5 * side, bladeThickness]));
    const gripY: M = relativeToMiddle ? 0 : middle;
    const gripX: M = AutoMovieArchetypeMeasure.product([side * mergedForm.gripHold, handleSpread]);
    const outline =
      side === 1
        ? mergedForm.hook
        : [...mergedForm.edge, { along: 1, across: mergedForm.tip }, ...mergedForm.spine];
    const section = (up: number): AutoMovieArchetypeSketch.ISection =>
      AutoMovieArchetypeSketch.section<string>(
        AutoMovieArchetypeMeasure.product([up, bladeThickness]),
        [...outline].reverse().map(({ along, across }) => ({
          point: [
            AutoMovieArchetypeMeasure.product([across, bladeWidth]),
            AutoMovieArchetypeMeasure.product([along - 0.5, bladeLength]),
          ],
          corner: true,
        })),
      );
    const bladeLeaf = AutoMovieArchetypePart.leaf({
      element: { ...bladeMatter, shape: { type: "box", width: bladeWidth, height: bladeThickness, depth: bladeLength } },
      ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
      drawing: AutoMovieArchetypeSketch.loft<string>([section(-0.5), section(0.5)]),
    });
    const tangLeaf = AutoMovieArchetypeBar.bent({
      matter: bladeMatter,
      points: [
        [0, y, 0],
        [
          AutoMovieArchetypeMeasure.product([side, mergedForm.tangOuter, handleSpread]),
          y,
          AutoMovieArchetypeMeasure.product([-1, mergedForm.tangInner, tang]),
        ],
        [AutoMovieArchetypeMeasure.product([side, handleSpread]), y, AutoMovieArchetypeMeasure.product([-1, tang])],
      ],
      section: { width: bladeThickness, thickness: tangWidth, across: [0, 1, 0] },
    });
    const gripLeaf = AutoMovieArchetypePart.leaf({
      element: { ...gripMatter, shape: { type: "box", width: handleWidth, height: gripLength, depth: handleThickness } },
      ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
      drawing: taperedLoft(
        mergedForm.grip.map(({ back, size: share, out }) => ({
          y: AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(0.5, back), gripLength]),
          width: AutoMovieArchetypeMeasure.product([share, handleWidth]),
          depth: AutoMovieArchetypeMeasure.product([share, handleThickness]),
          x: AutoMovieArchetypeMeasure.product([
            side,
            AutoMovieArchetypeMeasure.difference(out, mergedForm.gripHold),
            handleSpread,
          ]),
        })),
      ),
    });
    const gripSite = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [gripX, gripY, gripZ],
        [side, 0, 0],
        [0, 0, 1],
      ),
      length: gripLength,
      radius: AutoMovieArchetypeMeasure.product([
        0.5,
        AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.product([0.5, mergedForm.gripCut])),
        handleWidth,
      ]),
    });
    return { half, bladeLeaf, tangLeaf, gripLeaf, gripSite, y, gripX, gripY };
  };

  const lower = buildHalf(1, false);
  const upper = buildHalf(-1, true);

  const boltY = (side: 1 | -1): M =>
    AutoMovieArchetypeMeasure.sum([
      middle,
      AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([bladeThickness, AutoMovieArchetypeMeasure.product([0.5, head])])]),
    ]);
  const boltLeaf = AutoMovieArchetypeBar.straight({ matter: boltMatter, length: head, radius: boltRadius });

  const rootPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    pivotJoint: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, middle, 0], []), "both"),
    boltMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(boltY(1), AutoMovieArchetypeMeasure.product([0.5, head])), 0], []),
      "support",
    ),
    nutMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(boltY(-1), AutoMovieArchetypeMeasure.product([0.5, head])), 0], []),
      "support",
    ),
    lowerBladeMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, lower.y, bladeZ], []), "support"),
    lowerTangMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    lowerGripMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.turns([lower.gripX, lower.gripY, gripZ], [{ axis: "x", degrees: 90 }]),
      "support",
    ),
  };
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    lowerGrip: lower.gripSite,
    cutEdge: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, middle, AutoMovieArchetypeMeasure.product([mergedForm.throat, bladeLength])], []),
    }),
  };

  const pivotPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    upperBladeMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, upper.y, bladeZ], []), "support"),
    upperTangMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    upperGripMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.turns([upper.gripX, upper.gripY, gripZ], [{ axis: "x", degrees: 90 }]),
      "support",
    ),
  };
  const pivotSites: Record<string, AutoMovieArchetypeContact.Site> = {
    upperGrip: upper.gripSite,
    blade: AutoMovieArchetypeContact.tip({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [
          AutoMovieArchetypeMeasure.product([mergedForm.tip, bladeWidth]),
          AutoMovieArchetypeMeasure.product([0.5, bladeThickness]),
          bladeLength,
        ],
        [0, 0, 1],
        [1, 0, 0],
      ),
    }),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(rootPorts, rootSites)),
    pivotFrame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(pivotPorts, pivotSites)),
    bolt: AutoMovieArchetypePart.use(boltLeaf),
    nut: AutoMovieArchetypePart.use(boltLeaf),
    lowerBlade: AutoMovieArchetypePart.use(lower.bladeLeaf),
    lowerTang: AutoMovieArchetypePart.use(lower.tangLeaf),
    lowerGrip: AutoMovieArchetypePart.use(lower.gripLeaf),
    upperBlade: AutoMovieArchetypePart.use(upper.bladeLeaf),
    upperTang: AutoMovieArchetypePart.use(upper.tangLeaf),
    upperGrip: AutoMovieArchetypePart.use(upper.gripLeaf),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    pivot: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", "pivotJoint"),
      AutoMovieArchetypePart.ref("pivotFrame", "base"),
      [0, opening],
    ),
    bolt: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "boltMount"), AutoMovieArchetypePart.ref("bolt", "base")),
    nut: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "nutMount"), AutoMovieArchetypePart.ref("nut", "base")),
    lowerBlade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "lowerBladeMount"), AutoMovieArchetypePart.ref("lowerBlade", "base")),
    lowerTang: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "lowerTangMount"), AutoMovieArchetypePart.ref("lowerTang", "base")),
    lowerGrip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "lowerGripMount"), AutoMovieArchetypePart.ref("lowerGrip", "base")),
    upperBlade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pivotFrame", "upperBladeMount"), AutoMovieArchetypePart.ref("upperBlade", "base")),
    upperTang: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pivotFrame", "upperTangMount"), AutoMovieArchetypePart.ref("upperTang", "base")),
    upperGrip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pivotFrame", "upperGripMount"), AutoMovieArchetypePart.ref("upperGrip", "base")),
  };
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    controls: { pivot: { joint: "pivot" } },
    sites: {
      lowerGrip: AutoMovieArchetypePart.ref("root", "lowerGrip"),
      upperGrip: AutoMovieArchetypePart.ref("pivotFrame", "upperGrip"),
      blade: AutoMovieArchetypePart.ref("pivotFrame", "blade"),
      cutEdge: AutoMovieArchetypePart.ref("root", "cutEdge"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
