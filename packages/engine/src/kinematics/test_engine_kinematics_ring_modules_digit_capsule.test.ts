import { AutoMovieEngineKinematics } from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IMotionHumanPerson } from "../../../../tooling/test-runner/src/support/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../../../tooling/test-runner/src/support/people/MOTION_HUMAN_PEOPLE";

/**
 * A hand phalanx's drawn rings lie within the capsule it collides as, so the
 * drawn finger never reaches past its collider.
 *
 * On the stored m-average person's rest display bones, a hand phalanx's
 * collider is the capsule of its girth radius `r` from its joint toward its
 * next joint, or toward its tip with the cap ending at the tip
 * (`AutoMovieHumanCanonicalProfile`'s capsule phalanges): the segment from the
 * joint to the tip set back by `min(r, span)`, inflated by `r`.
 *
 * 1. Every ring point of every hand phalanx module of both hands lies within that
 *    capsule, to 1e-9 m.
 * 2. A hand leaf longer than its radius ends on a ring of radius `r / 2` set back
 *    from the tip by `r (1 - sqrt(3) / 2)`, so its points lie on the cap, at
 *    `r` from the cap's centre to 1e-9 m.
 * 3. A toe leaf, whose collider is the hull of its own rings, keeps its end ring
 *    centred on its tip.
 */
export function test_engine_kinematics_ring_modules_digit_capsule(): void {
  const person: IMotionHumanPerson = MOTION_HUMAN_PEOPLE["m-average"];
  const body: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(person.params, {
      mass: person.mass,
      id: "m-average",
    });
  const bones: readonly IAutoMovieHumanBindBone[] =
    AutoMovieHumanCanonicalBody.display(body).bones;
  const byName: Map<string, IAutoMovieHumanBindBone> = new Map(
    bones.map(
      (b: IAutoMovieHumanBindBone): [string, IAutoMovieHumanBindBone] => [
        b.bone,
        b,
      ],
    ),
  );
  const modules: IAutoMovieResolveHumanoidRingModules.IModule[] =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidRingModules(bones);
  const digit: RegExp =
    /^(?:left|right)(?:Thumb|Index|Middle|Ring|Little)(?:Metacarpal|Proximal|Intermediate|Distal)$/;

  function v(t: readonly [number, number, number]): IAutoMovieVector3 {
    return { x: t[0], y: t[1], z: t[2] };
  }
  function sub(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  }
  function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return a.x * b.x + a.y * b.y + a.z * b.z;
  }
  function segmentDistance(
    p: IAutoMovieVector3,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): number {
    const ab: IAutoMovieVector3 = sub(b, a);
    const t: number =
      dot(ab, ab) === 0
        ? 0
        : Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab)));
    const q: IAutoMovieVector3 = sub(p, {
      x: a.x + ab.x * t,
      y: a.y + ab.y * t,
      z: a.z + ab.z * t,
    });
    return Math.sqrt(dot(q, q));
  }

  let checked: number = 0;
  for (const module of modules) {
    const bone: IAutoMovieHumanBindBone = byName.get(module.bone)!;
    const child: IAutoMovieHumanBindBone | undefined = bones.find(
      (b: IAutoMovieHumanBindBone): boolean => b.parent === bone.bone,
    );
    if (digit.test(bone.bone)) {
      // The capsule the profile builds for the phalanx.
      const from: IAutoMovieVector3 = v(bone.position);
      const leaf: boolean = child === undefined && bone.tip !== null;
      const end: IAutoMovieVector3 =
        child !== undefined ? v(child.position) : v(bone.tip ?? bone.position);
      const axis: IAutoMovieVector3 = sub(end, from);
      const span: number = Math.sqrt(dot(axis, axis));
      const inward: number = leaf ? Math.min(bone.radius, span) : 0;
      const to: IAutoMovieVector3 = {
        x: end.x - (axis.x / span) * inward,
        y: end.y - (axis.y / span) * inward,
        z: end.z - (axis.z / span) * inward,
      };
      // 1.
      const outside: number = Math.max(
        ...module.rings.flatMap(
          (ring: IAutoMovieResolveHumanoidRingModules.IRing): number[] =>
            ring.points.map(
              (p: IAutoMovieVector3): number =>
                segmentDistance(p, from, to) - bone.radius,
            ),
        ),
      );
      TestValidator.predicate(
        `${bone.bone}'s rings lie within its capsule (${(outside * 1000).toFixed(6)} mm outside)`,
        outside <= 1e-9,
      );
      // 2.
      if (leaf && span > bone.radius) {
        const last: IAutoMovieResolveHumanoidRingModules.IRing =
          module.rings[module.rings.length - 1]!;
        const back: number = Math.sqrt(
          dot(sub(end, last.centre), sub(end, last.centre)),
        );
        TestValidator.predicate(
          `${bone.bone}'s end ring is set back r (1 - sqrt(3) / 2) from its tip`,
          Math.abs(back - bone.radius * (1 - Math.sqrt(3) / 2)) <= 1e-9,
        );
        TestValidator.predicate(
          `${bone.bone}'s end ring lies on the capsule's cap`,
          last.points.every(
            (p: IAutoMovieVector3): boolean =>
              Math.abs(segmentDistance(p, from, to) - bone.radius) <= 1e-9,
          ),
        );
      }
      ++checked;
    } else if (/^(?:left|right)(?:Hallux|Toe[2-5])Distal$/.test(bone.bone)) {
      // 3.
      if (bone.tip === null || child !== undefined) continue;
      const last: IAutoMovieResolveHumanoidRingModules.IRing =
        module.rings[module.rings.length - 1]!;
      const tip: IAutoMovieVector3 = v(bone.tip);
      TestValidator.predicate(
        `${bone.bone}'s end ring stays on its tip`,
        Math.sqrt(dot(sub(tip, last.centre), sub(tip, last.centre))) <= 1e-12,
      );
    }
  }
  TestValidator.equals("hand phalanx modules checked", checked, 30);
}
