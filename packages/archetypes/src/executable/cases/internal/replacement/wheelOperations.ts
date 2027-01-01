import { AutoMovieArchetypeWheelModule } from "../../../../templates/vehicles/AutoMovieArchetypeWheelModule";
import { expectProduct } from "./expectProduct";

export const WHEEL_OPERATIONS = [
  ["AC31:WheelModule.caster", "WheelModule", "caster", "braked=true", () => {
    expectProduct(AutoMovieArchetypeWheelModule.caster({ braked: true }), { ports: ["mark"], controls: ["swivel", "roll"] });
  }],
  ["AC31:WheelModule.compose", "WheelModule", "compose", "wheelDetail=high", () => {
    expectProduct(AutoMovieArchetypeWheelModule.compose({ wheelDetail: "high", hub: AutoMovieArchetypeWheelModule.hub(), wheel: AutoMovieArchetypeWheelModule.tyre(), band: { radius: 0.3, interval: [0.02, 0.18], material: "rubber" } }), { ports: ["mark"], controls: ["spin"] });
  }],
  ["AC31:WheelModule.helm", "WheelModule", "helm", "default", () => {
    expectProduct(AutoMovieArchetypeWheelModule.helm({ range: [-360, 360] }), { ports: ["base", "mark"], controls: ["steer"] });
  }],
  ["AC31:WheelModule.hub", "WheelModule", "hub", "default", () => {
    expectProduct(AutoMovieArchetypeWheelModule.hub(), { ports: ["base", "mount", "fastenerMount"], sites: ["liftMount"] });
  }],
  ["AC31:WheelModule.pairedAxle", "WheelModule", "pairedAxle", "rolling=true", () => {
    expectProduct(AutoMovieArchetypeWheelModule.pairedAxle({ rolling: true }), { ports: ["leftMark", "rightMark"] });
  }],
  ["AC31:WheelModule.spokedRing", "WheelModule", "spokedRing", "spokes=4", () => {
    expectProduct(AutoMovieArchetypeWheelModule.spokedRing({ spokes: 4 }), { ports: ["mark"] });
  }],
  ["AC31:WheelModule.tyre", "WheelModule", "tyre", "default", () => {
    expectProduct(AutoMovieArchetypeWheelModule.tyre(), { ports: ["mark"], kg: 2 });
  }],
] as const;
