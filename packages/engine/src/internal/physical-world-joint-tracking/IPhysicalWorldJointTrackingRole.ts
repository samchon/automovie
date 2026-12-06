/** A joint's part in one limb of the balance's pattern. */
export interface IPhysicalWorldJointTrackingRole {
  /** Its child is in the limb's chain. */
  chained: boolean;

  /** Its child is in the limb's chain or contacts. */
  member: boolean;

  /** Its child is the limb's endpoint or a contact. */
  foot: boolean;

  /** Its child is the chain's first. */
  first: boolean;
}
