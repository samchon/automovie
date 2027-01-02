# src/templates/animals/AutoMovieArchetypeAnimalTack.ts#AutoMovieArchetypeAnimalTack.equipment

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeAnimalTack.equipment` forwards its arguments to `src/internal/templates/fauna/animal-parts/declareQuadrupedEquipmentPart.ts#declareQuadrupedEquipmentPart`. The public call in `src/internal/templates/animal-mounts/attachQuadrupedEquipment.ts#attachQuadrupedEquipment` uses this operation directly. The yoke exports the hitch. A pack exports the two load sites and their reflection. The default pack is selected only when neither is given. Hook dimensions remain expressions for Geometry.

- satisfied: true

# src/templates/animals/AutoMovieArchetypeAnimalTack.ts#AutoMovieArchetypeAnimalTack.lead

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeAnimalTack.lead` forwards its arguments to `src/internal/templates/fauna/animal-parts/declareQuadrupedLeadPart.ts#declareQuadrupedLeadPart`. The public call in `src/internal/templates/animal-mounts/attachQuadrupedLead.ts#attachQuadrupedLead` uses this operation directly. The collar holds the ring and the lead turns on the endless leadSwivel hinge. The free end and grip retain separate ports. Geometry resolves the hinge and Physics evaluates the specified mass.

- satisfied: true

# src/templates/animals/AutoMovieArchetypeAnimalTack.ts#AutoMovieArchetypeAnimalTack.halter

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeAnimalTack.halter` forwards its arguments to `src/internal/templates/equid/animal-parts/declareHalterPart.ts#declareHalterPart`. The public call in `src/internal/templates/animal-mounts/attachHalter.ts#attachHalter` uses this operation directly. The noseband carries the lead ring. The crown hinge carries the grip and buckle. Its range uses the supplied opening angle. Geometry resolves those frames and the compiler applies the mass.

- satisfied: true

# src/templates/animals/AutoMovieArchetypeAnimalTack.ts#AutoMovieArchetypeAnimalTack.hobble

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeAnimalTack.hobble` forwards its arguments to `src/internal/templates/equid/animal-parts/declareHobblePart.ts#declareHobblePart`. The public call in `src/internal/templates/animal-mounts/attachHobble.ts#attachHobble` uses this operation directly. The carrier locates the two cuffs on opposite sides of the strap midpoint. Each cannon port and cuff site stays on its own cuff. Geometry resolves the fixed anchors and Physics evaluates the strap span and mass.

- satisfied: true

# src/templates/animals/AutoMovieArchetypeAnimalTack.ts#AutoMovieArchetypeAnimalTack.packLoad

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeAnimalTack.packLoad` forwards its arguments to `src/internal/templates/pack-load/declarePackLoadPart.ts#declarePackLoadPart`. The public call in `src/internal/templates/animal-mounts/attachPackLoad.ts#attachPackLoad` uses this operation directly. A null side omits that box. Each remaining box passes its own mass and the shared measurements to LoadMount.loadBox. LoadMount.part joins the boxes to the pad. Geometry resolves the half span and Physics owns mass properties.

- satisfied: true
