import { AutoMovieArchetypeCushion as Cushion } from "../../../../primitives/media/AutoMovieArchetypeCushion";
import { AutoMovieArchetypeFilling as Filling } from "../../../../primitives/media/AutoMovieArchetypeFilling";
import { AutoMovieArchetypeLamp as Lamp } from "../../../../primitives/media/AutoMovieArchetypeLamp";
import { AutoMovieArchetypeNet as Net } from "../../../../primitives/media/AutoMovieArchetypeNet";
import { AutoMovieArchetypePull as Pull } from "../../../../primitives/media/AutoMovieArchetypePull";
import { AutoMovieArchetypeSheet as Sheet } from "../../../../primitives/media/AutoMovieArchetypeSheet";
import { AutoMovieArchetypeStream as Stream } from "../../../../primitives/media/AutoMovieArchetypeStream";
import { expectProduct } from "./expectProduct";

const matter = { material: "fabric", color: "#808080", roughness: 0.5, weight: { type: "measured", kg: 0.2 } } as const;
const outline = [{ x: -0.3, y: -0.2 }, { x: 0.3, y: -0.2 }, { x: 0.3, y: 0.2 }, { x: -0.3, y: 0.2 }];
const look = { color: "#4a90d9", roughness: 0.2 };
function port(y: number) {
  return { frame: { xyz: [0, y, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } as const;
}

export const MEDIA_OPERATIONS = [
  ["AC12:Sheet.part", "Sheet", "part", "default", () => {
    expectProduct(Sheet.part({ matter, outline, thickness: 0.002, fabric: { bending: 0.001 }, along: "x", open: 0.4, source: "fixture", pins: { left: [-0.3, 0.2], right: [0.3, 0.2] } }), { ports: ["left", "right"], kg: 0.2 });
  }],
  ["AC12:Net.part", "Net", "part", "weave=true", () => {
    expectProduct(Net.part({ weave: true, matter, outline, twine: 0.002, backing: 0.003, families: [{ along: { x: 0, y: 1 }, pitch: 0.1 }, { along: { x: 1, y: 0 }, pitch: 0.1 }] }), { ports: ["base"], kg: 0.2 });
  }],
  ["AC12:Cushion.part", "Cushion", "part", "default", () => {
    expectProduct(Cushion.part({
      matter: { ...matter, material: "foam" }, width: 0.5, height: 0.1, depth: 0.4, round: 0.2,
      yields: { type: "squeeze", area: 0.03, readings: [{ load: 50, depth: 0.02 }, { load: 120, depth: 0.05 }], greatest: 0.08, source: "fixture" },
    }), { kg: 0.2 });
  }],
  ["AC12:Lamp.part", "Lamp", "part", "default", () => {
    expectProduct(Lamp.part({
      body: {
        type: "leaf", element: {
          shape: { type: "box", width: 0.1, height: 0.05, depth: 0.1 },
          weight: { type: "measured", kg: 0.2 }, color: "#806040", roughness: 0.4,
          emissive: { r: 1, g: 0.8, b: 0.5, a: null, hex: null },
        },
        ports: { base: port(-0.025), top: port(0.025) },
      },
      light: { type: "point", color: { r: 1, g: 0.9, b: 0.8, a: null, hex: null }, intensity: 20, range: 4, at: "top" },
    }), { kg: 0.2, ports: ["top"] });
  }],
  ["AC12:Filling.part", "Filling", "part", "default", () => {
    expectProduct(Filling.part({ room: { type: "box", width: 0.1, height: 0.2, depth: 0.1 }, level: { share: 0.5 }, density: 1000, look }), { ports: ["base"] });
  }],
  ["AC12:Stream.part", "Stream", "part", "default", () => {
    expectProduct(Stream.part({ flow: 0.0001, speed: 1.5, falls: 0.4, look }), { ports: ["base"] });
  }],
  ["AC12:Pull.part", "Pull", "part", "default", () => {
    expectProduct(Pull.part({ matter: { material: "wood", weight: { type: "density", kgPerM3: 1 } }, length: 0.2, radius: 0.005, stand: 0.03 }), { sites: ["grip"] });
  }],
] as const;
