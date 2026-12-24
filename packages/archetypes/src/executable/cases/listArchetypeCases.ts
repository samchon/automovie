import type { IArchetypeCase } from "./IArchetypeCase";
import { joinArchetypeCases } from "./internal/joinArchetypeCases";
import { aircraftCases } from "./aircraftCases";
import { applianceCases } from "./applianceCases";
import { ballCases } from "./ballCases";
import { batCases } from "./batCases";
import { bedCases } from "./bedCases";
import { bicycleCases } from "./bicycleCases";
import { breakageCases } from "./breakageCases";
import { buildingAccessCases } from "./buildingAccessCases";
import { carCases } from "./carCases";
import { carWheelCases } from "./carWheelCases";
import { cartCases } from "./cartCases";
import { carriedCases } from "./carriedCases";
import { cellFrontCases } from "./cellFrontCases";
import { containerCases } from "./containerCases";
import { courtCases } from "./courtCases";
import { deckCases } from "./deckCases";
import { deviceCases } from "./deviceCases";
import { elevatorCases } from "./elevatorCases";
import { dinghyCases } from "./dinghyCases";
import { domesticAnimalCases } from "./domesticAnimalCases";
import { draggedCases } from "./draggedCases";
import { fieldCases } from "./fieldCases";
import { furnitureCases } from "./furnitureCases";
import { glidingCases } from "./glidingCases";
import { gymCases } from "./gymCases";
import { handholdCases } from "./handholdCases";
import { helicopterCases } from "./helicopterCases";
import { kayakCases } from "./kayakCases";
import { keyboardCases } from "./keyboardCases";
import { instrumentCases } from "./instrumentCases";
import { scenicContainerCases } from "./scenicContainerCases";
import { vesselCases } from "./vesselCases";
import { scenicShipCases } from "./scenicShipCases";
import { tackCases } from "./tackCases";
import { boatSeatCases } from "./boatSeatCases";
import { chariotPoleCases } from "./chariotPoleCases";
import { hurdleCases } from "./hurdleCases";
import { highJumpCases } from "./highJumpCases";
import { jumpPitCases } from "./jumpPitCases";
import { startingGateCases } from "./startingGateCases";
import { raceRailCases } from "./raceRailCases";
import { trainingCases } from "./trainingCases";
import { stageToolCases } from "./stageToolCases";
import { stagePouchCases } from "./stagePouchCases";
import { barrierPlatformCases } from "./barrierPlatformCases";
import { treeCases } from "./treeCases";
import { halterCases } from "./halterCases";
import { unevenBarsCases } from "./unevenBarsCases";
import { lightingCases } from "./lightingCases";
import { motorcycleCases } from "./motorcycleCases";
import { movingWalkwayCases } from "./movingWalkwayCases";
import { mountedFixtureCases } from "./mountedFixtureCases";
import { openingCases } from "./openingCases";
import { outdoorCases } from "./outdoorCases";
import { plumbingCases } from "./plumbingCases";
import { pramCases } from "./pramCases";
import { railCarriageCases } from "./railCarriageCases";
import { seatCases } from "./seatCases";
import { spacecraftCases } from "./spacecraftCases";
import { streetFixtureCases } from "./streetFixtureCases";
import { strikingCases } from "./strikingCases";
import { switchCases } from "./switchCases";
import { tableCases } from "./tableCases";
import { throwingCases } from "./throwingCases";
import { transitBusCases } from "./transitBusCases";
import { vaultingCases } from "./vaultingCases";
import { wheelchairCases } from "./wheelchairCases";
import { wildlifeCases } from "./wildlifeCases";
import { fixtureDimensionCases } from "./fixtureDimensionCases";
import { plantCases } from "./plantCases";
import { paddleCases } from "./paddleCases";
import { tablewareCases } from "./tablewareCases";
import { householdCases } from "./householdCases";
import { handheldCases } from "./handheldCases";
import { swungCases } from "./swungCases";
import { tabletopCases } from "./tabletopCases";
import { smallGoodsCases } from "./smallGoodsCases";
import { mobilityCases } from "./mobilityCases";
import { divingCases } from "./divingCases";
import { personalCases } from "./personalCases";
import { carrierCases } from "./carrierCases";
import { furnishingCases } from "./furnishingCases";
import { storageCases } from "./storageCases";
import { pocketCases } from "./pocketCases";
import { workshopCases } from "./workshopCases";
import { dishCases } from "./dishCases";
import { drinkwareCases } from "./drinkwareCases";
import { craftCases } from "./craftCases";
import { implementCases } from "./implementCases";
import { textileCases } from "./textileCases";
import { canopyCases } from "./canopyCases";
import { buildingTopicCases } from "./topics/buildingTopicCases";
import { devicesTopicCases } from "./topics/devicesTopicCases";
import { furnishingTopicCases } from "./topics/furnishingTopicCases";
import { hobbyTopicCases } from "./topics/hobbyTopicCases";
import { creatureTopicCases } from "./topics/creatureTopicCases";
import { mechanismTopicCases } from "./topics/mechanismTopicCases";
import { householdTopicCases } from "./topics/householdTopicCases";
import { wornTopicCases } from "./topics/wornTopicCases";

/**
 * Every model case that states a promise, by name.
 *
 * Each family keeps its cases in a file of its own in this folder, named
 * `<family>Cases.ts`. The file of its subject in `topics` lists it with one
 * line. Begin a case's name with its family's.
 */
export function listArchetypeCases(): Readonly<Record<string, IArchetypeCase>> {
  return joinArchetypeCases([
    ...buildingTopicCases,
    ...devicesTopicCases,
    ...furnishingTopicCases,
    ...hobbyTopicCases,
    ...creatureTopicCases,
    ...mechanismTopicCases,
    ...householdTopicCases,
    ...wornTopicCases,
    aircraftCases,
    applianceCases,
    ballCases,
    batCases,
    bedCases,
    bicycleCases,
    breakageCases,
    buildingAccessCases,
    carCases,
    carWheelCases,
    carriedCases,
    cellFrontCases,
    containerCases,
    courtCases,
    deckCases,
    deviceCases,
    elevatorCases,
    dinghyCases,
    draggedCases,
    fieldCases,
    furnitureCases,
    glidingCases,
    gymCases,
    helicopterCases,
    keyboardCases,
    lightingCases,
    motorcycleCases,
    mountedFixtureCases,
    openingCases,
    outdoorCases,
    plumbingCases,
    pramCases,
    railCarriageCases,
    seatCases,
    spacecraftCases,
    streetFixtureCases,
    strikingCases,
    switchCases,
    tableCases,
    throwingCases,
    transitBusCases,
    vaultingCases,
    wheelchairCases,
    wildlifeCases,
    fixtureDimensionCases,
    plantCases,
    paddleCases,
    kayakCases,
    cartCases,
    halterCases,
    chariotPoleCases,
    hurdleCases,
    highJumpCases,
    jumpPitCases,
    startingGateCases,
    raceRailCases,
    trainingCases,
    stageToolCases,
    stagePouchCases,
    barrierPlatformCases,
    treeCases,
    unevenBarsCases,
    boatSeatCases,
    movingWalkwayCases,
    instrumentCases,
    tackCases,
    handholdCases,
    domesticAnimalCases,
    scenicContainerCases,
    vesselCases,
    scenicShipCases,
    tablewareCases,
    householdCases,
    handheldCases,
    swungCases,
    tabletopCases,
    smallGoodsCases,
    mobilityCases,
    divingCases,
    personalCases,
    carrierCases,
    furnishingCases,
    storageCases,
    pocketCases,
    workshopCases,
    dishCases,
    drinkwareCases,
    craftCases,
    implementCases,
    textileCases,
    canopyCases,
  ]);
}
