# src/primitives/garment/AutoMovieArchetypeGarmentBand.ts#AutoMovieArchetypeGarmentBand.strip

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeGarmentBand.strip` forwards its arguments to `src/internal/primitives/garment-piece/declareStrip.ts#declareStrip`. The public call in `src/internal/primitives/garment-piece/declareStrap.ts#declareStrap` uses this operation directly. The strap passes width, length, allowance and free edges into four chart runs. Only curved ends receive a midpoint expression. GarmentChart.panel supplies their ports and garmentLimits records the cut bounds. The garment compiler evaluates the width expression and checks the allowance.

- satisfied: true
