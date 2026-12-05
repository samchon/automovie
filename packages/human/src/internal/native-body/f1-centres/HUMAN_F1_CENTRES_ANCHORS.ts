/**
 * The authored path datums that follow a joint centre of their own frame: each keeps f1's offset from that joint centre in the frame
 * they share. The arm's path starts inside the thorax below the glenohumeral centre and the armpit's cutters stand beside it, so all
 * of them follow the shoulder's joint centre when a shoulder breadth moves it. Provisional: one person gives the offset, not its law.
 */
export const HUMAN_F1_CENTRES_ANCHORS: Readonly<Record<string, string>> = {
  armRoot: "humerus",
  armTurn: "humerus",
  armpit: "humerus",
  "axilla.0": "humerus",
  "axilla.1": "humerus",
  "axilla.2": "humerus",
  "axilla.3": "humerus",
  "vault.0": "humerus",
  "vault.1": "humerus",
};
