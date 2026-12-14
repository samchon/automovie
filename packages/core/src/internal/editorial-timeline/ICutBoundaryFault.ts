/** The sampling fault that prevented a cut boundary sample. */
export interface ICutBoundaryFault {
  success: false;

  /** The thrown message. */
  fault: string;
}
