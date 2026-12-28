import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IBoneTree } from "../part-templates/IBoneTree";
import { declareBoneTree } from "../part-templates/declareBoneTree";
import { tinted } from "../part-templates/tinted";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedFitting } from "./IQuadrupedFitting";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";
import { declareQuadrupedBarrel } from "./declareQuadrupedBarrel";
import { declareQuadrupedHeadBones } from "./declareQuadrupedHeadBones";
import { declareQuadrupedLimbBones } from "./declareQuadrupedLimbBones";
import { measureQuadrupedFigure } from "./measureQuadrupedFigure";

/**
 * One four-legged animal of any kind, standing square on level ground with the middle of its
 * trunk over the origin, `+Z` ahead and its left on `+X`.
 *
 * Each bone hangs on the one before it and is a public control and port of its name. A pose
 * with the values of both sides exchanged mirrors a symmetrically equipped animal.
 */
export function declareQuadrupedPart(
  input: IQuadrupedPartInput,
): IAutoMoviePartAssembly {
  const figure: IQuadrupedFigure = measureQuadrupedFigure(input);
  const fittings: readonly IQuadrupedFitting[] = input.fittings?.(figure) ?? [];
  const body: Readonly<Record<string, IBoneTree.IBone>> = {
    ...declareQuadrupedBarrel(figure, input),
    ...declareQuadrupedHeadBones(figure, input),
    ...Object.assign(
      {},
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.map((limb) =>
        declareQuadrupedLimbBones(limb, figure, input),
      ),
    ),
  };
  const { coat, tail } = input.colors;
  const tails: ReadonlySet<string> = new Set(AutoMovieArchetypeQuadrupedBody.TAIL);
  const bones: Record<string, IBoneTree.IBone> = Object.fromEntries(
    Object.entries(body).map(([name, bone]) => [
      name,
      { ...bone, solids: tinted(bone.solids ?? {}, tails.has(name) ? tail : coat) },
    ]),
  );
  // A whole part goes on at the port that waits for it.
  for (const [port, bone] of MOUNTS) {
    const part = input.attachments?.[port];
    const own: IBoneTree.IBone = bones[bone]!;
    if (part !== undefined)
      bones[bone] = {
        ...own,
        mounts: { ...own.mounts, [port]: { ...own.ports?.[port], part } },
      };
  }
  for (const { on, bones: more } of fittings) {
    for (const [name, worn] of Object.entries(on ?? {})) {
      const own: IBoneTree.IBone = bones[name]!;
      bones[name] = {
        ...own,
        solids: { ...own.solids, ...worn.solids },
        ports: { ...own.ports, ...worn.ports },
        sites: { ...own.sites, ...worn.sites },
        mounts: { ...own.mounts, ...worn.mounts },
      };
    }
    Object.assign(bones, more);
  }

  // A symmetry names controls and sites, never ports.
  const names: ReadonlySet<string> = new Set(
    Object.values(bones).flatMap(({ axes, sites }) =>
      Object.keys({ ...axes, ...sites }),
    ),
  );
  const middle: readonly string[] = Object.entries(bones).flatMap(
    ([name, { axes }]) =>
      /^(left|right)/.test(name)
        ? []
        : Object.keys(axes ?? {}).filter((axis) => axis !== name),
  );
  const couplings = fittings.flatMap((fitting) => fitting.couplings ?? []);
  return declareBoneTree({
    base: "trunk",
    bones,
    totalKg: input.massKg,
    rig: {
      symmetries: fittings.some((item) => item.asymmetric) ? undefined : [
        declareMirrorSymmetry(
          [...names].flatMap((left): [string, string][] => {
            const right: string = left.replace(/^left/, "right");
            return right !== left && names.has(right) ? [[left, right]] : [];
          }),
          // A median bone turns aside and about itself the other way in the mirror.
          middle,
        ),
      ],
      ...(couplings.length > 0 ? { couplings } : {}),
    },
  });
}

/** The ports that another part may be stated for, each with the bone it lies on. */
const MOUNTS = [
  ["saddleMount", "trunk"],
  ["hitchMount", "trunk"],
  ["headgearMount", "head"],
] as const;
