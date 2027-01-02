# src/templates/vehicles/AutoMovieArchetypeRunningWheel.ts#AutoMovieArchetypeRunningWheel.tyre

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRunningWheel.tyre` forwards its arguments to `src/internal/templates/transport/part-templates/declareTyrePart.ts#declareTyrePart`. The public call in `src/internal/templates/wheel-assembly/declareWheelModulePart.ts#declareWheelModulePart` uses this operation directly. An omitted wheel selects this tyre. Two tube stations carry the supplied bore and outer radius. The tread and midpoint mark survive alongside the optional seat fit and the supplied drawing takes precedence over the contoured ring. Geometry evaluates the half width and rolling radius.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeRunningWheel.ts#AutoMovieArchetypeRunningWheel.hub

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRunningWheel.hub` forwards its arguments to `src/internal/templates/transport/part-templates/declareWheelHubPart.ts#declareWheelHubPart`. The public call in `src/internal/templates/wheel-assembly/declareWheelModulePart.ts#declareWheelModulePart` uses this operation directly. Only an absent hub calls this operation. Rotor.part joins the flange to the carrier bearing and seats the pilot on the flange. It exposes the carrier foot, flange mount and pilot fastener while retaining the lift site. Geometry checks the mount fit and Kinematics resolves spin.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeRunningWheel.ts#AutoMovieArchetypeRunningWheel.spokedRing

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRunningWheel.spokedRing` forwards its arguments to `src/internal/templates/transport/part-templates/declareSpokedRingPart.ts#declareSpokedRingPart`. The public call in `src/internal/templates/wheel-carriers/declareHelmPart.ts#declareHelmPart` uses this operation directly. The helm may supply a ring or request the standard one. A counted group references one spoke with symbolic pitch and opposite pair limits. The hub boss exports seat and tread, while the rim exports mark and grip. Geometry places the copies. A helm adds no rolling band.

- satisfied: true
