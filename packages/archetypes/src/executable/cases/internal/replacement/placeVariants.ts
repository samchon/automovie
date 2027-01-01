import { expectProduct } from "./expectProduct";
import { AutoMovieArchetypeAccessHardware } from "../../../../templates/architecture/AutoMovieArchetypeAccessHardware";
import { AutoMovieArchetypeAtm } from "../../../../templates/architecture/AutoMovieArchetypeAtm";
import { AutoMovieArchetypeBarbell } from "../../../../templates/gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeBarrel } from "../../../../templates/furniture/AutoMovieArchetypeBarrel";
import { AutoMovieArchetypeBin } from "../../../../templates/architecture/AutoMovieArchetypeBin";
import { AutoMovieArchetypeBoard } from "../../../../templates/architecture/AutoMovieArchetypeBoard";
import { AutoMovieArchetypeBollard } from "../../../../templates/architecture/AutoMovieArchetypeBollard";
import { AutoMovieArchetypeBoxingGlove } from "../../../../templates/gym/AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypeCamel } from "../../../../templates/animals/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeCellFront } from "../../../../templates/architecture/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeCello } from "../../../../templates/music/AutoMovieArchetypeCello";
import { AutoMovieArchetypeConsole } from "../../../../templates/furniture/AutoMovieArchetypeConsole";
import { AutoMovieArchetypeControl } from "../../../../templates/architecture/AutoMovieArchetypeControl";
import { AutoMovieArchetypeCrosstie } from "../../../../templates/architecture/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeDeer } from "../../../../templates/animals/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeDog } from "../../../../templates/animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeDrawerUnit } from "../../../../templates/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeElevator } from "../../../../templates/architecture/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeEscalator } from "../../../../templates/architecture/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeExerciseBall } from "../../../../templates/gym/AutoMovieArchetypeExerciseBall";
import { AutoMovieArchetypeExerciseMat } from "../../../../templates/gym/AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeFireRing } from "../../../../templates/nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeFloorCushion } from "../../../../templates/furniture/AutoMovieArchetypeFloorCushion";
import { AutoMovieArchetypeGarmentStorage } from "../../../../templates/furniture/AutoMovieArchetypeGarmentStorage";
import { AutoMovieArchetypeGate } from "../../../../templates/architecture/AutoMovieArchetypeGate";
import { AutoMovieArchetypeGroomingBrush } from "../../../../templates/animals/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeGuitar } from "../../../../templates/music/AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeHandhold } from "../../../../templates/architecture/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeHandrailBar } from "../../../../templates/architecture/AutoMovieArchetypeHandrailBar";
import { AutoMovieArchetypeHighChair } from "../../../../templates/furniture/AutoMovieArchetypeHighChair";
import { AutoMovieArchetypeHingedCabinet } from "../../../../templates/furniture/AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeJumpRope } from "../../../../templates/gym/AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeJumpRopeHandle } from "../../../../templates/gym/AutoMovieArchetypeJumpRopeHandle";
import { AutoMovieArchetypeKerb } from "../../../../templates/architecture/AutoMovieArchetypeKerb";
import { AutoMovieArchetypeKettlebell } from "../../../../templates/gym/AutoMovieArchetypeKettlebell";
import { AutoMovieArchetypeLadder } from "../../../../templates/architecture/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeLoad } from "../../../../templates/furniture/AutoMovieArchetypeLoad";
import { AutoMovieArchetypeMattress } from "../../../../templates/furniture/AutoMovieArchetypeMattress";
import { AutoMovieArchetypeMirror } from "../../../../templates/architecture/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeOx } from "../../../../templates/animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypeParallelBars } from "../../../../templates/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePayStation } from "../../../../templates/architecture/AutoMovieArchetypePayStation";
import { AutoMovieArchetypePlatformBed } from "../../../../templates/furniture/AutoMovieArchetypePlatformBed";
import { AutoMovieArchetypePullUpBar } from "../../../../templates/gym/AutoMovieArchetypePullUpBar";
import { AutoMovieArchetypeQuadruped } from "../../../../templates/animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedLead } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedLead";
import { AutoMovieArchetypeRamp } from "../../../../templates/architecture/AutoMovieArchetypeRamp";
import assert from "node:assert/strict";
import { readPart } from "../../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeResistanceBand } from "../../../../templates/gym/AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeRetailCheckout } from "../../../../templates/furniture/AutoMovieArchetypeRetailCheckout";
import { AutoMovieArchetypeRock } from "../../../../templates/nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeRowingMachine } from "../../../../templates/gym/AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSafe } from "../../../../templates/furniture/AutoMovieArchetypeSafe";
import { AutoMovieArchetypeSaloonDoor } from "../../../../templates/architecture/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeSeat } from "../../../../templates/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeShowcase } from "../../../../templates/furniture/AutoMovieArchetypeShowcase";
import { AutoMovieArchetypeSignPost } from "../../../../templates/architecture/AutoMovieArchetypeSignPost";
import { AutoMovieArchetypeSled } from "../../../../templates/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeStairs } from "../../../../templates/architecture/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeStilt } from "../../../../templates/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeStorage } from "../../../../templates/furniture/AutoMovieArchetypeStorage";
import { AutoMovieArchetypeSwitch } from "../../../../templates/architecture/AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeTable } from "../../../../templates/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeTent } from "../../../../templates/nature/AutoMovieArchetypeTent";
import { AutoMovieArchetypeTrafficCone } from "../../../../templates/architecture/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeTrampoline } from "../../../../templates/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeTrapBar } from "../../../../templates/gym/AutoMovieArchetypeTrapBar";
import { AutoMovieArchetypeTree } from "../../../../templates/nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeTurnstile } from "../../../../templates/architecture/AutoMovieArchetypeTurnstile";
import { AutoMovieArchetypeUnevenBars } from "../../../../templates/gym/AutoMovieArchetypeUnevenBars";
import { AutoMovieArchetypeValve } from "../../../../templates/architecture/AutoMovieArchetypeValve";
import { AutoMovieArchetypeVendingMachine } from "../../../../templates/architecture/AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypeViolin } from "../../../../templates/music/AutoMovieArchetypeViolin";
import { AutoMovieArchetypeWall } from "../../../../templates/architecture/AutoMovieArchetypeWall";
import { AutoMovieArchetypeWindow } from "../../../../templates/architecture/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeWindowCovering } from "../../../../templates/architecture/AutoMovieArchetypeWindowCovering";

export const PLACE_VARIANTS = [
  ["AC34:Dog", "Dog", "part", "cohort=pet", () =>
    expectProduct(AutoMovieArchetypeDog.part({ cohort: "pet" }), { controls: ["head"], ports: ["muzzle"] })],
  ["AC34:Ox", "Ox", "part", "horns=false", () =>
    expectProduct(AutoMovieArchetypeOx.part({ horns: false }), { controls: ["head"], ports: ["muzzle"] })],
  ["AC34:Quadruped", "Quadruped", "part", "kind=cat", () =>
    expectProduct(AutoMovieArchetypeQuadruped.part({ kind: "cat" }), { controls: ["head"], ports: ["muzzle"] })],
  ["AC34:QuadrupedLead", "QuadrupedLead", "part", "side=left", () =>
    expectProduct(AutoMovieArchetypeQuadrupedLead.part({ side: "left" }), { ports: ["lead"], controls: ["leadSwivel"] })],
  ["AC34:GroomingBrush", "GroomingBrush", "part", "model=covalliero", () =>
    expectProduct(AutoMovieArchetypeGroomingBrush.part({ model: "covalliero" }), { sites: ["face", "grip"] })],
  ["AC34:Camel", "Camel", "part", "cohort=maur1", () =>
    expectProduct(AutoMovieArchetypeCamel.part({ cohort: "maur1" }), { controls: ["head"], ports: ["muzzle"] })],
  ["AC34:Deer", "Deer", "part", "cohort=boso-adult-female", () =>
    expectProduct(AutoMovieArchetypeDeer.part({ cohort: "boso-adult-female" }), { controls: ["head"], ports: ["muzzle"] })],
  ["AC32:CellFront", "CellFront", "part", "source=published", () =>
    expectProduct(AutoMovieArchetypeCellFront.part({ source: "published" }), { ports: ["base", "bar1", "bar7"], sites: ["bar1", "bar7"] })],
  ["AC32:Elevator", "Elevator", "part", "rear=true", () =>
    expectProduct(AutoMovieArchetypeElevator.part({ rear: true }), { sites: ["entrance", "inside", "rearEntrance"] })],
  ["AC32:Escalator", "Escalator", "part", "speed=0.5", () =>
    expectProduct(AutoMovieArchetypeEscalator.part({ speed: 0.5 }), { sites: ["incline", "leftHandrail"] })],
  ["AC32:Gate", "Gate", "part", "kind=speedGate", () =>
    expectProduct(AutoMovieArchetypeGate.part({ kind: "speedGate" }), { sites: ["passage"] })],
  ["AC32:SaloonDoor", "SaloonDoor", "part", "size=30in", () =>
    expectProduct(AutoMovieArchetypeSaloonDoor.part({ size: "30in" }), { sites: ["leftPush", "rightPush", "passage"] })],
  ["AC32:Stairs", "Stairs", "part", "occupancy=under50", () =>
    expectProduct(AutoMovieArchetypeStairs.part({ occupancy: "under50", steps: 4, riser: 0.15, rail: "none" }), { sites: ["landing"] })],
  ["AC32:Wall", "Wall", "part", "kind=full", () =>
    expectProduct(AutoMovieArchetypeWall.part({ kind: "full" }), { sites: ["face", "top"] })],
  ["AC32:Window", "Window", "part", "kind=casement", () =>
    expectProduct(AutoMovieArchetypeWindow.part({ kind: "casement" }), { sites: ["aperture", "sillEdge"] })],
  ["AC33:AccessHardware", "AccessHardware", "part", "kind=key", () =>
    expectProduct(AutoMovieArchetypeAccessHardware.part({ kind: "key" }), { sites: ["bowGrip"] })],
  ["AC33:Control", "Control", "part", "kind=lever", () =>
    expectProduct(AutoMovieArchetypeControl.part({ kind: "lever" }), { sites: ["knob"] })],
  ["AC33:Mirror", "Mirror", "part", "kind=wall", () =>
    expectProduct(AutoMovieArchetypeMirror.part({ kind: "wall" }), { sites: ["face"] })],
  ["AC33:Turnstile", "Turnstile", "part", "kind=tripod", () =>
    expectProduct(AutoMovieArchetypeTurnstile.part({ kind: "tripod" }), { sites: ["armBar"] })],
  ["AC33:VendingMachine", "VendingMachine", "part", "model=Merchant 4", () =>
    expectProduct(AutoMovieArchetypeVendingMachine.part({ model: "Merchant 4" }), { sites: ["face", "bin"] })],
  ["AC33:WindowCovering", "WindowCovering", "part", "kind=curtain", () =>
    expectProduct(AutoMovieArchetypeWindowCovering.part({ kind: "curtain" }), { sites: ["leftDrawEdge"] })],
  ["AC32:Atm", "Atm", "part", "sizes=published", () =>
    expectProduct(AutoMovieArchetypeAtm.part({ sizes: "published" }), { sites: ["cash", "face"] })],
  ["AC32:Bar", "HandrailBar", "part", "kind=high", () =>
    expectProduct(AutoMovieArchetypeHandrailBar.part({ kind: "high" }), { sites: ["bar"] })],
  ["AC32:Bin", "Bin", "part", "kind=wheelieBin", () =>
    expectProduct(AutoMovieArchetypeBin.part({ kind: "wheelieBin" }), { sites: ["mouth"] })],
  ["AC32:Board", "Board", "part", "kind=whiteboard", () =>
    expectProduct(AutoMovieArchetypeBoard.part({ kind: "whiteboard" }), { sites: ["face"] })],
  ["AC32:Bollard", "Bollard", "part", "model=R-1007-04", () =>
    expectProduct(AutoMovieArchetypeBollard.part({ model: "R-1007-04" }), { sites: ["post", "top"] })],
  ["AC32:Crosstie", "Crosstie", "part", "section=6x8in", () =>
    expectProduct(AutoMovieArchetypeCrosstie.part({ section: "6x8in" }), { sites: ["top", "edge"] })],
  ["AC32:Handhold", "Handhold", "part", "kind=pole", () =>
    expectProduct(AutoMovieArchetypeHandhold.part({ kind: "pole" }), { sites: ["pole"] })],
  ["AC32:Kerb", "Kerb", "part", "kind=kerb", () =>
    expectProduct(AutoMovieArchetypeKerb.part({ kind: "kerb" }), { sites: ["edge", "top"] })],
  ["AC32:Ladder", "Ladder", "part", "kind=fixed", () =>
    expectProduct(AutoMovieArchetypeLadder.part({ kind: "fixed" }), { sites: ["leftRail", "rightRail", "rung1", "rung8"] })],
  ["AC32:PayStation", "PayStation", "part", "sizes=published", () =>
    expectProduct(AutoMovieArchetypePayStation.part({ sizes: "published" }), { sites: ["face"] })],
  ["AC32:Ramp", "Ramp", "part", "rail=none", () =>
    expectProduct(AutoMovieArchetypeRamp.part({ rail: "none" }), { sites: ["slope", "landing"] })],
  ["AC32:SignPost", "SignPost", "part", "model=STOP 30 in", () =>
    expectProduct(AutoMovieArchetypeSignPost.part({ model: "STOP 30 in" }), { sites: ["face", "post"] })],
  ["AC32:Switch", "Switch", "part", "kind=rocker", () =>
    expectProduct(AutoMovieArchetypeSwitch.part({ kind: "rocker" }), { sites: ["upper", "lower"] })],
  ["AC32:TrafficCone", "TrafficCone", "part", "model=cone 18 in", () =>
    expectProduct(AutoMovieArchetypeTrafficCone.part({ model: "cone 18 in" }), { sites: ["top"] })],
  ["AC32:Valve", "Valve", "part", "model=4in", () =>
    expectProduct(AutoMovieArchetypeValve.part({ model: "4in" }), { sites: ["wheel"] })],
  ["AC33:Barrel", "Barrel", "part", "model=DWG20443", () =>
    expectProduct(AutoMovieArchetypeBarrel.part({ model: "DWG20443" }), { sites: ["top"] })],
  ["AC33:Console", "Console", "part", "size=48in", () =>
    expectProduct(AutoMovieArchetypeConsole.part({ size: "48in" }), { sites: ["top", "edge"] })],
  ["AC33:DrawerUnit", "DrawerUnit", "part", "kind=filingCabinet", () =>
    expectProduct(AutoMovieArchetypeDrawerUnit.part({ kind: "filingCabinet" }), { sites: ["top"] })],
  ["AC33:FloorCushion", "FloorCushion", "part", "kind=pouf", () =>
    expectProduct(AutoMovieArchetypeFloorCushion.part({ kind: "pouf" }), { sites: ["seat"] })],
  ["AC33:GarmentStorage", "GarmentStorage", "part", "kind=garmentRack", () =>
    expectProduct(AutoMovieArchetypeGarmentStorage.part({ kind: "garmentRack" }), { sites: ["rail"] })],
  ["AC33:HighChair", "HighChair", "part", "tray=true", () =>
    expectProduct(AutoMovieArchetypeHighChair.part({ tray: true }), { sites: ["seat", "top"] })],
  ["AC33:HingedCabinet", "HingedCabinet", "part", "kind=locker", () =>
    expectProduct(AutoMovieArchetypeHingedCabinet.part({ kind: "locker" }), { sites: ["doorPull"] })],
  ["AC33:Load", "Load", "part", "kind=crate", () =>
    expectProduct(AutoMovieArchetypeLoad.part({ kind: "crate" }), { sites: ["top"] })],
  ["AC33:Mattress", "Mattress", "part", "size=double", () =>
    expectProduct(AutoMovieArchetypeMattress.part({ size: "double" }), { sites: ["top"] })],
  ["AC33:PlatformBed", "PlatformBed", "part", "kind=double", () =>
    expectProduct(AutoMovieArchetypePlatformBed.part({ kind: "double" }), { sites: ["leftSide", "rightSide"] })],
  ["AC33:RetailCheckout", "RetailCheckout", "part", "kind=barcodeScanner", () =>
    expectProduct(AutoMovieArchetypeRetailCheckout.part({ kind: "barcodeScanner" }), { sites: ["scanWindow"] })],
  ["AC33:Safe", "Safe", "part", "hinge=left", () =>
    expectProduct(AutoMovieArchetypeSafe.part({ hinge: "left" }), { sites: ["inside"] })],
  ["AC33:Seat", "Seat", "part", "kind=office", () =>
    expectProduct(AutoMovieArchetypeSeat.part({ kind: "office" }), { sites: ["seat"] })],
  ["AC33:Showcase", "Showcase", "part", "model=PW/SC482", () =>
    expectProduct(AutoMovieArchetypeShowcase.part({ model: "PW/SC482" }), { sites: ["inside"] })],
  ["AC33:Storage", "Storage", "part", "kind=bookcase", () =>
    expectProduct(AutoMovieArchetypeStorage.part({ kind: "bookcase" }), { sites: ["top"] })],
  ["AC33:Table", "Table", "part", "kind=serviceCounter", () =>
    expectProduct(AutoMovieArchetypeTable.part({ kind: "serviceCounter" }), { sites: ["top"] })],
  ["AC35:Barbell", "Barbell", "part", "kind=mens", () =>
    expectProduct(AutoMovieArchetypeBarbell.part({ kind: "mens" }), { sites: ["leftGrip", "rightGrip"] })],
  ["AC35:BoxingGlove", "BoxingGlove", "part", "hand=left", () =>
    expectProduct(AutoMovieArchetypeBoxingGlove.part({ hand: "left" }), { sites: ["wear"] })],
  ["AC35:ExerciseBall", "ExerciseBall", "part", "fill=air", () =>
    expectProduct(AutoMovieArchetypeExerciseBall.part({ fill: "air" }), { sites: ["top"] })],
  ["AC35:ExerciseMat", "ExerciseMat", "part", "kind=yoga", () =>
    expectProduct(AutoMovieArchetypeExerciseMat.part({ kind: "yoga" }), { sites: ["top"] })],
  ["AC35:JumpRope", "JumpRope", "part", "cable=10ft", () =>
    expectProduct(AutoMovieArchetypeJumpRope.part({ cable: "10ft" }), { sites: ["leftGrip", "rightGrip"] })],
  ["AC35:JumpRopeHandle", "JumpRopeHandle", "part", "handle=SR-1L", () =>
    expectProduct(AutoMovieArchetypeJumpRopeHandle.part({ handle: "SR-1L" }), { sites: ["grip", "cordMount"] })],
  ["AC35:Kettlebell", "Kettlebell", "part", "base=false", () =>
    expectProduct(AutoMovieArchetypeKettlebell.part({ base: false }), { sites: ["grip"] })],
  ["AC35:ParallelBars", "ParallelBars", "part", "kind=parallelBars", () =>
    expectProduct(AutoMovieArchetypeParallelBars.part({ kind: "parallelBars" }), { sites: ["leftGrip", "rightGrip"] })],
  ["AC35:PullUpBar", "PullUpBar", "part", "kind=horizontalBar", () =>
    expectProduct(AutoMovieArchetypePullUpBar.part({ kind: "horizontalBar" }), { sites: ["bar"] })],
  ["AC35:ResistanceBand", "ResistanceBand", "part", "kind=loop", () =>
    {
      readPart(AutoMovieArchetypeResistanceBand.part({ kind: "loop" }), (band) => {
        assert.deepEqual(band.sites().filter((id) => id.endsWith("Loop")), []);
        band.shifts("far", { stretch: 0.1 }, [0, 0, 0.1]);
      });
      expectProduct(AutoMovieArchetypeResistanceBand.part({ kind: "loop", opening: 0.12 }), { sites: ["nearLoop", "farLoop"] });
    }],
  ["AC35:RowingMachine", "RowingMachine", "part", "legs=standard", () =>
    expectProduct(AutoMovieArchetypeRowingMachine.part({ legs: "standard" }), { sites: ["seat", "handle"] })],
  ["AC35:Sled", "Sled", "part", "model=Slice", () =>
    expectProduct(AutoMovieArchetypeSled.part({ model: "Slice" }), { sites: ["top"] })],
  ["AC35:Stilt", "Stilt", "part", "brace=false", () =>
    expectProduct(AutoMovieArchetypeStilt.part({ brace: false }), { sites: ["foot", "tip"] })],
  ["AC35:Trampoline", "Trampoline", "part", "hemEdges=true", () =>
    expectProduct(AutoMovieArchetypeTrampoline.part({ hemEdges: true }), { sites: ["top"] })],
  ["AC35:TrapBar", "TrapBar", "part", "raise=false", () =>
    expectProduct(AutoMovieArchetypeTrapBar.part({ raise: false }), { sites: ["leftGrip", "rightGrip"] })],
  ["AC35:UnevenBars", "UnevenBars", "part", "sag=false", () =>
    expectProduct(AutoMovieArchetypeUnevenBars.part({ sag: false }), { sites: ["highBar", "lowBar"] })],
  ["AC37:Cello", "Cello", "part", "kind=cello", () =>
    expectProduct(AutoMovieArchetypeCello.part({ kind: "cello" }), { sites: ["endpin", "fingerboard"] })],
  ["AC37:Guitar", "Guitar", "part", "handed=right", () =>
    expectProduct(AutoMovieArchetypeGuitar.part({ handed: "right" }), { sites: ["neck", "body"] })],
  ["AC37:Violin", "Violin", "part", "handed=right", () =>
    expectProduct(AutoMovieArchetypeViolin.part({ handed: "right" }), { sites: ["neck"] })],
  ["AC34:FireRing", "FireRing", "part", "kind=campground", () =>
    expectProduct(AutoMovieArchetypeFireRing.part({ kind: "campground" }), { sites: ["edge"] })],
  ["AC34:Rock", "Rock", "part", "kind=cobble", () =>
    expectProduct(AutoMovieArchetypeRock.part({ kind: "cobble" }), { sites: ["grip"] })],
  ["AC34:Tent", "Tent", "part", "kind=reliefFamily", () =>
    expectProduct(AutoMovieArchetypeTent.part({ kind: "reliefFamily" }), { sites: ["inside"] })],
  ["AC34:Tree", "Tree", "part", "kind=whiteOak", () =>
    expectProduct(AutoMovieArchetypeTree.part({ kind: "whiteOak" }), { sites: ["trunk"] })],
] as const;
