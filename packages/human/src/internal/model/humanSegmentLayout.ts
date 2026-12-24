import type {
  AutoMovieHumanoidBone,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

export function humanSegmentLayout(
  body: IAutoMovieModelProducts.IHumanoid,
): ICarrier[] {
  const links = new Map<AutoMovieHumanoidBone, AutoMovieHumanoidBone | null>();
  const layout: ICarrier[] = [];
  // humanHumanoid emits a carrier at its first anatomical station in
  // parent-first order. Later joints riding it retain their own centres.
  let station = 0;
  for (const { bone, parent } of body.skeleton.bones) {
    while (body.joints[station]!.carrier !== bone) ++station;
    const [x, y, z] = body.joints[station++]!.position;
    const ancestor = parent === null ? null : links.get(parent)!;
    // These controls have no independent solid in the rigid polygon figure.
    if (bone === "jaw" || bone.endsWith("Eye") || bone.endsWith("Shoulder")) {
      links.set(bone, ancestor);
      continue;
    }
    layout.push({ bone, parent: ancestor, origin: { x, y, z } });
    links.set(bone, bone);
  }
  return layout;
}

interface ICarrier {
  readonly bone: AutoMovieHumanoidBone;
  readonly parent: AutoMovieHumanoidBone | null;
  readonly origin: IAutoMovieVector3;
}
