/**
 * A supplied surface cannot give consistently oriented edge or vertex normals.
 * This is an input failure, separate from a failed point query or an internal fault.
 */
export class SignedMeshFeatureError extends Error {
  public override readonly name: string = "SignedMeshFeatureError";
}
