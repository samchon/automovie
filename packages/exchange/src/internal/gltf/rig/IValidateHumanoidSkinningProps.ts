import type { IAccessorSource } from "../accessor/IAccessorSource";

/** Source hierarchy and geometry records used to check humanoid skinning. */
export interface IValidateHumanoidSkinningProps {
  nodes: unknown[];
  meshes: unknown[];
  skins: unknown[];
  source: IAccessorSource;
}
