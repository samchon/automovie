/**
 * Each command a scene needs that `@automovie/motions` does not ship yet, by
 * its gallery name, with the open issue that files it.
 *
 * A scene that names one is set aside with `refusedUntil` set to its issue:
 * `SceneStatus.flaws` admits the name in that scene alone, and the bake and
 * the scene checks hold the scene out. An entry goes once its template lands
 * and `MotionInventory` binds the name, which the gallery's unit suite
 * requires. Campaign #4948 bundles the issues.
 */
export const MISSING_COMMANDS = {
  // Daily life and handling.
  checkPhone: 4912,
  photograph: 4912,
  selfie: 4912,
  smoke: 4913,
  lightCigarette: 4913,
  applyLipstick: 4913,
  applyCream: 4913,
  blowNose: 4913,
  fanSelf: 4913,
  tiptoe: 4914,
  mopTwoHanded: 4918,
  aidWalk: 4966,
  jacketOn: 4974,
  approachCart: 4975,

  // Exercise and stretch.
  aSkip: 4924,
  jumpRope: 4924,
  burpee: 4924,
  wallSit: 4925,
  hipThrust: 4925,
  benchPress: 4926,
  rowing: 4926,
  cycling: 4926,
  seatedFold: 4929,
  hurdlerStretch: 4929,
  pnfHamstring: 4929,
  sledPush: 4944,

  // Sport.
  chestTrap: 4965,
  thighTrap: 4965,
  goalkeeperDiveLeft: 4965,
  goalkeeperDiveRight: 4965,
  slidingTackle: 4965,
  cartwheelRight: 4930,
  barSwing: 4930,
  cartwheelLeft: 4930,
  roundOffLeft: 4930,
  roundOffRight: 4930,
  frontHandspring: 4930,
  handspringVault: 4930,
  fosburyFlop: 4931,
  hammerTurn: 4931,
  golfDrive: 4933,
  golfPutt: 4933,
  readyPosition: 4862,
  splitStep: 4862,
  golfAddress: 4862,
  battingStance: 4935,
  baseballHit: 4935,

  // Fight and combat.
  armWrestle: 4945,
  grapple: 4942,
  sabre: 4946,
} as const satisfies Readonly<Record<string, number>>;
