/** How a door's leaf moves and what that leaves room for. */
export interface IDoorMotion {
  /** What the door is called. */
  name: string;

  /** The joint of a leaf that stands by itself, not in a building. */
  joint: "hinge" | "slide";

  /** Whether the leaf runs into a pocket of its jamb; otherwise it turns about its edge. */
  runs: boolean;

  /** Whether the leaf takes a latch's hardware and a deadbolt; otherwise it has bars alone. */
  locks: boolean;
}
