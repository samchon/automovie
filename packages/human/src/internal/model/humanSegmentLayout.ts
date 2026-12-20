import type { AutoMovieHumanoidBone, IAutoMovieModelProducts, IAutoMovieVector3 } from "@automovie/interface";

interface ICarrier {
  readonly bone: AutoMovieHumanoidBone;
  readonly parent: AutoMovieHumanoidBone | null;
  readonly origin: IAutoMovieVector3;
}

export function humanSegmentLayout(body: IAutoMovieModelProducts.IHumanoid): ICarrier[] {
  const pivots = new Map<AutoMovieHumanoidBone, IAutoMovieVector3>();
  for (const { bone, carrier, position } of body.joints)
    if (bone === carrier || bone === "leftHalluxProximal" || bone === "rightHalluxProximal")
      pivots.set(carrier, { x: position[0], y: position[1], z: position[2] });
  const links = new Map<AutoMovieHumanoidBone, AutoMovieHumanoidBone | null>();
  const layout: ICarrier[] = [];
  for (const { bone, parent } of body.skeleton.bones) {
    const ancestor = parent === null ? null : links.get(parent)!;
    // These controls have no independent solid in the rigid polygon figure.
    if (bone === "jaw" || bone.endsWith("Eye") || bone.endsWith("Shoulder")) {
      links.set(bone, ancestor);
      continue;
    }
    layout.push({ bone, parent: ancestor, origin: pivots.get(bone)! });
    links.set(bone, bone);
  }
  return layout;
}
