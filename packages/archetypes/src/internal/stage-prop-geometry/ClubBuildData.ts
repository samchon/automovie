/**
 * The professional rule on a bat's size.
 */
const RULE: string =
  "Official Baseball Rules 2024, rule 3.02(a), a bat at most 2.61 in across at its thickest (https://www.baseball.ca/uploads/files/2024%20Rules/2024%20MLB%20Official%20Rules%20-%20EN.pdf)";

/**
 * A maker's straight batons.
 */
const BATON: string =
  "Monadnock MP straight polycarbonate batons, 24 and 26 in long and 1.25 in across (https://www.defense-technology.com/?p=2138)";

export const ClubBuildData = {
  RULE,
  BATON,
} as const;
