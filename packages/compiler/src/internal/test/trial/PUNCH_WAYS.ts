/**
 * The movement of each joint of a straight punch: seconds before the contact at which
 * it begins, degrees where it starts, turns and meets, and the share of the movement
 * that is done at the contact.
 *
 * @reference VencesBrito and others 2011, J Electromyogr Kinesiol 21:1023, 18 trained
 *   people: seconds and angles of arm and elbow in a straight punch of karate.
 * @reference Wan and Liu 2026, PMC13285485, 17 boxers: the turn of the trunk by 73
 *   degrees, from which its seconds are computed. Here the trunk turns by 40, because
 *   the plain person cannot turn further than 45. The starts are test data.
 */
export const PUNCH_WAYS = [
  { of: "waist", axis: "turn", begins: 0.413, start: -25, turn: -40, at: 0, share: 0.745 },
  { of: "rightShoulder", axis: "x", begins: 0.237, start: 0, turn: -33, at: 33, share: 0.634 },
  { of: "rightShoulder", axis: "twist", begins: 0.161, start: 0, turn: 6, at: -12, share: 0.671 },
  { of: "rightElbow", axis: "bend", begins: 0.112, start: 120, turn: 132, at: 75, share: 0.675 },
] as const;
