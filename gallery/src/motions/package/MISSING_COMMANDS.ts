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
  tossHeld: 4916,
  throwAimed: 4916,
  toss: 4916,
  carryLoad: 4917,
  mopTwoHanded: 4918,
  waterEntry: 4919,
  aidWalk: 4966,
  jacketOn: 4974,
  approachCart: 4975,

  // Exercise and stretch.
  buttKicks: 4924,
  aSkip: 4924,
  jumpRope: 4924,
  burpee: 4924,
  splitSquat: 4925,
  wallSit: 4925,
  stepUp: 4925,
  hipThrust: 4925,
  snatch: 4926,
  benchPress: 4926,
  rowing: 4926,
  cycling: 4926,
  warriorOne: 4928,
  warriorTwo: 4928,
  triangle: 4928,
  sunSalutation: 4928,
  calfStretch: 4929,
  lungeTwist: 4929,
  seatedFold: 4929,
  hurdlerStretch: 4929,
  pnfHamstring: 4929,

  // Sport.
  throwIn: 4915,
  setShot: 4915,
  twoHandCatch: 4915,
  header: 4965,
  chestTrap: 4965,
  thighTrap: 4965,
  goalkeeperDiveLeft: 4965,
  goalkeeperDiveRight: 4965,
  slidingTackle: 4965,
  kickBall: 4921,
  kickRight: 4921,
  kickLeft: 4921,
  cartwheelRight: 4930,
  barSwing: 4930,
  cartwheelLeft: 4930,
  roundOffLeft: 4930,
  roundOffRight: 4930,
  frontHandspring: 4930,
  handstand: 4930,
  handspringVault: 4930,
  frontSalto: 4930,
  backSalto: 4930,
  gymnastics: 4930,
  fosburyFlop: 4931,
  hammerTurn: 4931,
  relayIncoming: 4932,
  relayOutgoing: 4932,
  golfDrive: 4933,
  golfPutt: 4933,
  tennisForehandReturn: 4933,
  bend: 4933,
  volleyDig: 4934,
  volleySet: 4934,
  pitch: 4935,
  baseball: 4935,
  battingStance: 4935,
  baseballHit: 4935,
  catcherCrouch: 4935,
  fieldGrounder: 4935,
  sledPush: 4944,

  // Dance.
  spin: 4922,
  underarmTurn: 4922,

  // Fight and combat.
  shoved: 4940,
  wind: 4943,
  armWrestle: 4945,
  grapple: 4942,
  sabre: 4946,
} as const satisfies Readonly<Record<string, number>>;
