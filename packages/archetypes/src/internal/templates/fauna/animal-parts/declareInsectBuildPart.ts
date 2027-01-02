import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../../../templates/animals/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeLocalFrame } from "../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { INSECT_BUILD } from "../insect-geometry/INSECT_BUILD";
import { INSECT_COLORS } from "../insect-geometry/INSECT_COLORS";
import { declareJointedBuildPart } from "../jointed-legs/declareJointedBuildPart";
import type { PartMeasure } from "./PartMeasure";

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

const scaled = (f: PartMeasure, v: PartMeasure): PartMeasure =>
  f === 0 ? 0 : AutoMovieArchetypeMeasure.product([f, v]);

/**
 * Pure two-layer insect builder combining {@link declareJointedBuildPart} for
 * authored `bodies`/`limbs` with extruded multi-blade `wings` hinged at each
 * wing pair's exact `root` (`leftForeWing`, `leftHindWing`, etc.).
 */
export function declareInsectBuildPart(
  input: AutoMovieArchetypeInsect.IPartParams & {
    readonly build: Partial<AutoMovieArchetypeInsect.IBuild>;
    readonly colors?: Readonly<Partial<Record<AutoMovieArchetypeInsect.Colored, string>>>;
  },
): IAutoMoviePartAssembly {
  const { wings, ...bodyBuild } = { ...INSECT_BUILD, ...input.build };
  const colors = { ...INSECT_COLORS, ...input.colors };
  const colorOf = (c: AutoMovieArchetypeInsect.Colored | `#${string}`): string =>
    Object.hasOwn(colors, c) ? colors[c as AutoMovieArchetypeInsect.Colored] : c;
  const length: PartMeasure = input.length ?? 0.014;
  const massKg: PartMeasure = input.massKg ?? 0.0001;
  const material = input.material ?? "chitin";

  const baseAssembly = declareJointedBuildPart({
    build: bodyBuild,
    size: length,
    massKg,
    material,
    colors,
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });

  const ground = baseAssembly.uses[baseAssembly.base]!.part as IAutoMoviePartFrameOnly;
  const groundPorts: Record<string, ReturnType<typeof AutoMovieArchetypeLocalFrame.port>> = { ...ground.ports };
  const uses: Record<string, IAutoMoviePartUse> = { ...baseAssembly.uses };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = { ...baseAssembly.joins };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = { ...baseAssembly.controls };
  const pairs: (readonly [string, string])[] = [];

  for (const wing of wings) {
    const [out, up, ahead] = wing.root;
    const wingColor = colorOf(wing.color);
    for (const [side, sign] of SIDES) {
      const hingeKey = `${side}${wing.id}`;
      groundPorts[`${hingeKey}_from`] = AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.facing(
          [AutoMovieArchetypeMeasure.product([sign, out, length]), scaled(up, length), scaled(ahead, length)],
          [0, sign, 0],
          [sign, 0, 0],
        ),
        "support",
      );
      let prevUse = "ground";
      let prevPort = `${hingeKey}_from`;
      wing.blades.forEach((blade, idx) => {
        const bladeKey = `${side}${blade.id}`;
        uses[bladeKey] = AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.leaf({
            element: {
              shape: {
                type: "extrusion",
                outer: blade.outline.map(([across, forward]) => ({
                  x: AutoMovieArchetypeMeasure.product([sign, across, length]),
                  y: scaled(forward, length),
                })),
                holes: [],
                depth: scaled(wing.thickness, length),
              },
              material: "wing",
              color: wingColor,
              opacity: wing.opacity,
              weight: { type: "allocated", share: 0.01 },
            },
            ports: {
              base: AutoMovieArchetypeLocalFrame.port(
                idx === 0
                  ? AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([-0.5, wing.thickness, length])], [{ axis: "x", degrees: -90 }])
                  : AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]),
                "base",
              ),
              ...(idx < wing.blades.length - 1
                ? {
                    next: AutoMovieArchetypeLocalFrame.port(
                      AutoMovieArchetypeLocalFrame.quaternion([0, 0, AutoMovieArchetypeMeasure.product([-1, wing.thickness, length])], [0, 0, 0, 1]),
                      "support",
                    ),
                  }
                : {}),
            },
          }),
        );
        if (idx === 0) {
          joins[hingeKey] = AutoMovieArchetypePart.hinge(
            AutoMovieArchetypePart.ref(prevUse, prevPort),
            AutoMovieArchetypePart.ref(bladeKey, "base"),
            [-wing.ahead, wing.back],
          );
          controls[hingeKey] = { joint: hingeKey };
        } else {
          joins[`${bladeKey}Mount`] = AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref(prevUse, "next"),
            AutoMovieArchetypePart.ref(bladeKey, "base"),
          );
        }
        prevUse = bladeKey;
        prevPort = "next";
      });
    }
    pairs.push([`left${wing.id}`, `right${wing.id}`]);
  }

  uses[baseAssembly.base] = AutoMovieArchetypePart.use({ ...ground, ports: groundPorts });
  const existingSyms = baseAssembly.rig?.symmetries ?? [];
  return AutoMovieArchetypePart.assemble({
    ...baseAssembly,
    uses,
    joins,
    controls,
    rig: {
      ...baseAssembly.rig,
      symmetries: [
        ...existingSyms,
        ...(pairs.length > 0 ? [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "wings", across: "x", pairs })] : []),
      ],
    },
  });
}
