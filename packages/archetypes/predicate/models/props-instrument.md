# src/models/props/instrument/AutoMovieArchetypeCamera.ts#AutoMovieArchetypeCamera.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeCamera.create` only returns `createCameraArchetype(params, seed)`; the producer path declares the camera family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeCamera.create` reaches only `createCameraArchetype` and its declaration/data helpers plus genuine model-compiler services; no renamed or moved calculation appears on that path.

# src/models/props/instrument/AutoMovieArchetypeDesktopKeyboard.ts#AutoMovieArchetypeDesktopKeyboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeDesktopKeyboard.create` forwards directly to `createDesktopKeyboardArchetype(params, seed)`; that producer declares the desktop-keyboard family's dimensions, parts, repeats, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDesktopKeyboard.create` has no body work beyond `createDesktopKeyboardArchetype(params, seed)`; every helper on its producer route is declaration data or a genuine model-compiler service, never a hidden old calculation.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.create` delegates to `createDeviceArchetype(params, seed)`, whose dispatch selects the handheld-device family declaration and lets the model compiler compute geometry, placement, mass, contacts and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeDevice.create`, the path through `createDeviceArchetype(params, seed)` contains kind dispatch, device declaration helpers and genuine model-compiler services only; it holds no solver, check or moved calculation in internal code.

# src/models/props/instrument/AutoMovieArchetypeKeyboard.ts#AutoMovieArchetypeKeyboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeKeyboard.create` evaluates `createKeyboardArchetype(params, seed)`; its producer supplies the keyboard-family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeKeyboard.create`, the `createKeyboardArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

# src/models/props/instrument/AutoMovieArchetypeLaptop.ts#AutoMovieArchetypeLaptop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeLaptop.create` only returns `createLaptopArchetype(params, seed)`; the producer path declares the laptop family's dimensions, parts, repeats, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeLaptop.create` reaches only `createLaptopArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

# src/models/props/instrument/AutoMovieArchetypePhone.ts#AutoMovieArchetypePhone.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypePhone.create` forwards directly to `createPhoneArchetype(params, seed)`; that producer declares the phone family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypePhone.create` has no body work beyond `createPhoneArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

# src/models/props/instrument/AutoMovieArchetypeRadio.ts#AutoMovieArchetypeRadio.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeRadio.create` delegates to `createRadioArchetype(params, seed)`, leaving declaration data and own-dimension formulas to the producer and every geometric, mass and contact result to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Around `AutoMovieArchetypeRadio.create`, the path through `createRadioArchetype(params, seed)` contains declaration builders and model-compiler services only; it holds no solver, check or moved calculation in internal code.

# src/models/props/instrument/AutoMovieArchetypeRemote.ts#AutoMovieArchetypeRemote.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Calling `AutoMovieArchetypeRemote.create` evaluates `createRemoteArchetype(params, seed)`; its producer supplies the remote family declaration and the model compiler computes geometry, placement, contact sites, mass properties and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

For `AutoMovieArchetypeRemote.create`, the `createRemoteArchetype(params, seed)` delegation leads only to family declaration data and genuine model-compiler services; no helper renames or hides an old family calculation.

# src/models/props/instrument/AutoMovieArchetypeTablet.ts#AutoMovieArchetypeTablet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeTablet.create` only returns `createTabletArchetype(params, seed)`; the producer path declares the tablet family's dimensions, parts, connections, sites, physics and own formulas as data, and the model compiler computes the model and findings.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The implementation of `AutoMovieArchetypeTablet.create` reaches only `createTabletArchetype` and its declaration/data helpers plus genuine model-compiler services; no moved or hidden calculation sits on that route.

# src/models/props/instrument/AutoMovieArchetypeWatch.ts#AutoMovieArchetypeWatch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The body of `AutoMovieArchetypeWatch.create` forwards directly to `createWatchArchetype(params, seed)`; that producer declares the watch family's dimensions, parts, connections, sites, physics and own formulas for the model compiler to compute.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeWatch.create` has no body work beyond `createWatchArchetype(params, seed)`; the producer path consists of declaration and cited data helpers plus genuine model-compiler services, with no hidden old calculation.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.phone

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.phone` is a type-only callable signature for the phone producer; the runtime `PRODUCERS` binding returns `AutoMovieArchetypePhone.create`, which delegates the phone declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.phone` signature contains no function body, and its runtime binding points directly at `AutoMovieArchetypePhone.create`; no calculation is hidden in this interface member.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.camera

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.camera` types the camera producer callback, and the runtime `PRODUCERS` entry returns `AutoMovieArchetypeCamera.create`, which supplies the camera declaration to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.camera` member has no implementation body; its `PRODUCERS` getter only returns `AutoMovieArchetypeCamera.create`, so no calculation path exists in the signature.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.remote

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.remote` interface member declares the remote factory signature, while the runtime `PRODUCERS` getter returns `AutoMovieArchetypeRemote.create` and leaves compilation to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.remote` member is callable type metadata only; its runtime value comes from `AutoMovieArchetypeRemote.create`, and no body or hidden calculation belongs to this signature.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.tablet

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.tablet` states the tablet producer type; at runtime `PRODUCERS.tablet` returns `AutoMovieArchetypeTablet.create`, whose family declaration the model compiler resolves.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.tablet` declaration adds only an interface signature and resolves to `AutoMovieArchetypeTablet.create`; it contains no moved or hidden calculation.

# src/models/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.IProducers.walkieTalkie

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeDevice.IProducers.walkieTalkie` is the type of the walkie-talkie callback and its runtime `PRODUCERS` binding is `AutoMovieArchetypeRadio.create`, which delegates the radio declaration and model to the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeDevice.IProducers.walkieTalkie` member has no body, and its runtime getter returns `AutoMovieArchetypeRadio.create` directly; no calculation or helper body is hidden in its declaration.

# src/models/props/instrument/AutoMovieArchetypeKeyboard.ts#AutoMovieArchetypeKeyboard.IProducers.keyboard

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeKeyboard.IProducers.keyboard` types the desktop-keyboard producer, and the runtime `PRODUCERS.keyboard` getter returns `AutoMovieArchetypeDesktopKeyboard.create` for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeKeyboard.IProducers.keyboard` member is an interface signature with no body; its runtime binding `AutoMovieArchetypeDesktopKeyboard.create` supplies the computation path, not this member.

# src/models/props/instrument/AutoMovieArchetypeKeyboard.ts#AutoMovieArchetypeKeyboard.IProducers.laptop

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The `AutoMovieArchetypeKeyboard.IProducers.laptop` declares the laptop producer callback type, while `PRODUCERS.laptop` returns `AutoMovieArchetypeLaptop.create`, whose declaration the model compiler compiles.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The `AutoMovieArchetypeKeyboard.IProducers.laptop` declaration has no implementation body and its runtime getter simply returns `AutoMovieArchetypeLaptop.create`; it hides no calculation.
