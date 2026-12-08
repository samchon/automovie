/** The authored descent obtains its departure branch from the two entry plants. */
export interface ITreeClimbFromSupport {
  kind: "descend";
  tree: string;
  branch: "entered";
  drop: false;
}
