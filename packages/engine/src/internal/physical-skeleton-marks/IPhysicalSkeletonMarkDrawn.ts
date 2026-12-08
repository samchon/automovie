/** One drawn bone, from its parent segment, or one drawn joint. */
export interface IPhysicalSkeletonMarkDrawn {
  path: string;
  body: string;
  bone: string;
  parent?: string;
}
